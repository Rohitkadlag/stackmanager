import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.db.engine import get_db
from app.db.models.user import User, Hunter
from app.db.models.lead import Lead
from app.db.models.audit import PerformanceSnapshot
from app.api.deps import get_current_user, require_role
from app.schemas.hunter import HunterResponse, HunterListResponse, HunterPerformanceResponse, HunterCreateRequest

router = APIRouter(prefix="/hunters", tags=["Hunters"])


@router.get("/", response_model=HunterListResponse)
async def list_hunters(
    manager_id: uuid.UUID | None = None,
    available_only: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    query = select(Hunter).where(Hunter.tenant_id == current_user.tenant_id)
    if manager_id:
        query = query.where(Hunter.manager_id == manager_id)
    if available_only:
        query = query.where(Hunter.is_available == True)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query.options(selectinload(Hunter.user)))
    hunters = result.scalars().all()

    items = []
    for h in hunters:
        # Count active leads
        lead_count_q = select(func.count()).where(
            Lead.assigned_hunter_id == h.id,
            Lead.stage.notin_(["won", "lost"]),
        )
        active_leads = (await db.execute(lead_count_q)).scalar() or 0

        items.append(HunterResponse(
            id=h.id,
            user_id=h.user_id,
            full_name=h.user.full_name if h.user else None,
            email=h.user.email if h.user else None,
            manager_id=h.manager_id,
            employee_code=h.employee_code,
            base_city=h.base_city,
            specializations=h.specializations or [],
            max_active_leads=h.max_active_leads,
            is_available=h.is_available,
            capacity_limit=h.capacity_limit,
            active_leads_count=active_leads,
            created_at=h.created_at,
        ))

    return HunterListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/{hunter_id}")
async def get_hunter(
    hunter_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(Hunter).where(
            Hunter.id == hunter_id, Hunter.tenant_id == current_user.tenant_id
        ).options(selectinload(Hunter.user))
    )
    hunter = result.scalar_one_or_none()
    if not hunter:
        raise HTTPException(status_code=404, detail="Hunter not found")

    # Active leads count
    lead_count = (await db.execute(
        select(func.count()).where(
            Lead.assigned_hunter_id == hunter.id,
            Lead.stage.notin_(["won", "lost"]),
        )
    )).scalar() or 0

    return {
        "id": str(hunter.id),
        "user_id": str(hunter.user_id),
        "full_name": hunter.user.full_name if hunter.user else None,
        "email": hunter.user.email if hunter.user else None,
        "manager_id": str(hunter.manager_id) if hunter.manager_id else None,
        "employee_code": hunter.employee_code,
        "specializations": hunter.specializations or [],
        "max_active_leads": hunter.max_active_leads,
        "is_available": hunter.is_available,
        "active_leads_count": lead_count,
    }


@router.post("/")
async def create_hunter(
    req: HunterCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    hunter = Hunter(
        tenant_id=current_user.tenant_id,
        user_id=req.user_id,
        manager_id=req.manager_id,
        employee_code=req.employee_code,
        specializations=req.specializations,
        max_active_leads=req.max_active_leads,
    )
    db.add(hunter)
    await db.flush()
    await db.refresh(hunter)
    return {"id": str(hunter.id), "status": "created"}


@router.get("/{hunter_id}/performance")
async def get_hunter_performance(
    hunter_id: uuid.UUID,
    period: str = "monthly",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(PerformanceSnapshot).where(
            PerformanceSnapshot.hunter_id == hunter_id,
            PerformanceSnapshot.tenant_id == current_user.tenant_id,
            PerformanceSnapshot.period_type == period,
        ).order_by(PerformanceSnapshot.period_start.desc()).limit(12)
    )
    snapshots = result.scalars().all()

    # Also compute live stats
    leads_q = select(func.count()).where(Lead.assigned_hunter_id == hunter_id, Lead.tenant_id == current_user.tenant_id)
    total_leads = (await db.execute(leads_q)).scalar() or 0
    won_q = select(func.count()).where(Lead.assigned_hunter_id == hunter_id, Lead.stage == "won", Lead.tenant_id == current_user.tenant_id)
    won_leads = (await db.execute(won_q)).scalar() or 0

    return {
        "hunter_id": str(hunter_id),
        "live_stats": {
            "total_leads": total_leads,
            "won_leads": won_leads,
            "conversion_rate": round(won_leads / total_leads * 100, 1) if total_leads > 0 else 0,
        },
        "snapshots": [
            {
                "period_start": s.period_start.isoformat(),
                "period_end": s.period_end.isoformat(),
                "leads_assigned": s.leads_assigned,
                "leads_won": s.leads_won,
                "total_revenue": float(s.total_revenue or 0),
                "conversion_rate_pct": float(s.conversion_rate_pct or 0),
                "sla_compliance_pct": float(s.sla_compliance_pct or 0),
            }
            for s in snapshots
        ],
    }


@router.get("/{hunter_id}/leads")
async def get_hunter_leads(
    hunter_id: uuid.UUID,
    stage: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    query = select(Lead).where(
        Lead.assigned_hunter_id == hunter_id,
        Lead.tenant_id == current_user.tenant_id,
    )
    if stage:
        query = query.where(Lead.stage == stage)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(Lead.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)

    from app.schemas.lead import LeadResponse
    items = [LeadResponse.model_validate(r) for r in result.scalars().all()]
    return {"items": items, "total": total, "page": page, "page_size": page_size}
