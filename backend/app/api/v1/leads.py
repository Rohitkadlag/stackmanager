import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.lead import Lead, LeadAssignment, LeadStageHistory, LeadActivity
from app.api.deps import get_current_user, require_role
from app.core.audit import log_audit
from app.core.sla import calculate_sla_deadline
from app.schemas.lead import (
    LeadCreate, LeadUpdate, LeadStageUpdate, LeadAssignRequest,
    BulkAssignRequest, LeadReassignRequest, LeadActivityCreate,
    LeadResponse, LeadListResponse,
)

router = APIRouter(prefix="/leads", tags=["Leads"])


@router.get("/", response_model=LeadListResponse)
async def list_leads(
    stage: str | None = None,
    priority: str | None = None,
    hunter_id: uuid.UUID | None = None,
    territory_id: uuid.UUID | None = None,
    unassigned: bool | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Lead).where(Lead.tenant_id == current_user.tenant_id)

    if stage:
        query = query.where(Lead.stage == stage)
    if priority:
        query = query.where(Lead.priority == priority)
    if hunter_id:
        query = query.where(Lead.assigned_hunter_id == hunter_id)
    if territory_id:
        query = query.where(Lead.territory_id == territory_id)
    if unassigned:
        query = query.where(Lead.assigned_hunter_id.is_(None))
    if search:
        query = query.where(
            or_(
                Lead.contact_name.ilike(f"%{search}%"),
                Lead.company_name.ilike(f"%{search}%"),
                Lead.contact_email.ilike(f"%{search}%"),
            )
        )

    # Count
    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    # Paginate
    query = query.order_by(Lead.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    items = [LeadResponse.model_validate(r) for r in result.scalars().all()]

    return LeadListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/{lead_id}", response_model=LeadResponse)
async def get_lead(
    lead_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return LeadResponse.model_validate(lead)


@router.post("/", response_model=LeadResponse)
async def create_lead(
    req: LeadCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    sla_deadline = calculate_sla_deadline(now, 4)  # 4 business hours

    lead = Lead(
        tenant_id=current_user.tenant_id,
        source=req.source,
        source_reference=req.source_reference,
        company_name=req.company_name,
        contact_name=req.contact_name,
        contact_email=req.contact_email,
        contact_phone=req.contact_phone,
        location_city=req.location_city,
        location_state=req.location_state,
        priority=req.priority,
        estimated_value=req.estimated_value,
        product_interest=req.product_interest,
        territory_id=req.territory_id,
        store_id=req.store_id,
        notes=req.notes,
        tags=req.tags,
        assignment_sla_deadline=sla_deadline,
        created_by=current_user.id,
    )
    db.add(lead)
    await db.flush()

    # Stage history
    db.add(LeadStageHistory(
        tenant_id=current_user.tenant_id,
        lead_id=lead.id,
        from_stage=None,
        to_stage="new",
        changed_by=current_user.id,
    ))

    await log_audit(db, current_user.tenant_id, current_user.id, "create", "lead", lead.id)
    await db.refresh(lead)
    return LeadResponse.model_validate(lead)


@router.put("/{lead_id}", response_model=LeadResponse)
async def update_lead(
    lead_id: uuid.UUID,
    req: LeadUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    update_data = req.model_dump(exclude_unset=True)
    old_values = {}
    for key, value in update_data.items():
        old_values[key] = getattr(lead, key)
        setattr(lead, key, value)

    await log_audit(db, current_user.tenant_id, current_user.id, "update", "lead", lead.id, old_values, update_data)
    await db.refresh(lead)
    return LeadResponse.model_validate(lead)


@router.post("/{lead_id}/assign", response_model=LeadResponse)
async def assign_lead(
    lead_id: uuid.UUID,
    req: LeadAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    now = datetime.now(timezone.utc)
    lead.assigned_hunter_id = req.hunter_id
    lead.assigned_at = now
    lead.assigned_by = current_user.id
    lead.first_response_sla_deadline = calculate_sla_deadline(now, 8)

    if req.priority:
        lead.priority = req.priority

    # Assignment record
    db.add(LeadAssignment(
        tenant_id=current_user.tenant_id,
        lead_id=lead.id,
        hunter_id=req.hunter_id,
        assigned_by=current_user.id,
        assignment_type="manual",
        reason=req.reason,
        assigned_at=now,
        is_current=True,
    ))

    if lead.stage == "new":
        lead.stage = "contacted"
        db.add(LeadStageHistory(
            tenant_id=current_user.tenant_id,
            lead_id=lead.id,
            from_stage="new",
            to_stage="contacted",
            changed_by=current_user.id,
            reason="Auto-advanced on assignment",
        ))

    await log_audit(db, current_user.tenant_id, current_user.id, "assign", "lead", lead.id,
                    new_values={"hunter_id": str(req.hunter_id)})
    await db.refresh(lead)
    return LeadResponse.model_validate(lead)


@router.post("/bulk-assign")
async def bulk_assign_leads(
    req: BulkAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    now = datetime.now(timezone.utc)
    assigned_count = 0

    for lead_id in req.lead_ids:
        result = await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
        )
        lead = result.scalar_one_or_none()
        if not lead:
            continue

        lead.assigned_hunter_id = req.hunter_id
        lead.assigned_at = now
        lead.assigned_by = current_user.id
        lead.first_response_sla_deadline = calculate_sla_deadline(now, 8)

        db.add(LeadAssignment(
            tenant_id=current_user.tenant_id,
            lead_id=lead.id,
            hunter_id=req.hunter_id,
            assigned_by=current_user.id,
            assignment_type="bulk",
            reason=req.reason,
            assigned_at=now,
            is_current=True,
        ))
        assigned_count += 1

    return {"assigned": assigned_count, "total_requested": len(req.lead_ids)}


@router.post("/{lead_id}/reassign", response_model=LeadResponse)
async def reassign_lead(
    lead_id: uuid.UUID,
    req: LeadReassignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    old_hunter_id = lead.assigned_hunter_id
    now = datetime.now(timezone.utc)

    # Mark old assignment as ended
    old_assignments = await db.execute(
        select(LeadAssignment).where(
            LeadAssignment.lead_id == lead.id,
            LeadAssignment.is_current == True,
        )
    )
    for a in old_assignments.scalars().all():
        a.is_current = False
        a.unassigned_at = now

    # New assignment
    lead.assigned_hunter_id = req.new_hunter_id
    lead.assigned_at = now
    lead.assigned_by = current_user.id

    db.add(LeadAssignment(
        tenant_id=current_user.tenant_id,
        lead_id=lead.id,
        hunter_id=req.new_hunter_id,
        assigned_by=current_user.id,
        assignment_type="reassign",
        transfer_mode=req.transfer_mode,
        reason=req.reason,
        assigned_at=now,
        is_current=True,
    ))

    await log_audit(db, current_user.tenant_id, current_user.id, "reassign", "lead", lead.id,
                    old_values={"hunter_id": str(old_hunter_id)},
                    new_values={"hunter_id": str(req.new_hunter_id), "reason": req.reason})
    await db.refresh(lead)
    return LeadResponse.model_validate(lead)


@router.put("/{lead_id}/stage", response_model=LeadResponse)
async def update_lead_stage(
    lead_id: uuid.UUID,
    req: LeadStageUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    old_stage = lead.stage
    lead.stage = req.stage
    now = datetime.now(timezone.utc)

    if req.stage == "won":
        lead.won_at = now
    elif req.stage == "lost":
        lead.lost_at = now
        lead.lost_reason = req.reason
    elif req.stage == "qualified":
        lead.qualified_at = now

    db.add(LeadStageHistory(
        tenant_id=current_user.tenant_id,
        lead_id=lead.id,
        from_stage=old_stage,
        to_stage=req.stage,
        changed_by=current_user.id,
        reason=req.reason,
    ))

    await log_audit(db, current_user.tenant_id, current_user.id, "update", "lead", lead.id,
                    old_values={"stage": old_stage}, new_values={"stage": req.stage})
    await db.refresh(lead)
    return LeadResponse.model_validate(lead)


@router.get("/{lead_id}/activities")
async def get_lead_activities(
    lead_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(LeadActivity).where(
            LeadActivity.lead_id == lead_id,
            LeadActivity.tenant_id == current_user.tenant_id,
        ).order_by(LeadActivity.created_at.desc())
    )
    return [
        {
            "id": str(a.id),
            "activity_type": a.activity_type,
            "subject": a.subject,
            "body": a.body,
            "scheduled_at": a.scheduled_at.isoformat() if a.scheduled_at else None,
            "completed_at": a.completed_at.isoformat() if a.completed_at else None,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in result.scalars().all()
    ]


@router.post("/{lead_id}/activities")
async def create_lead_activity(
    lead_id: uuid.UUID,
    req: LeadActivityCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify lead exists
    result = await db.execute(
        select(Lead).where(Lead.id == lead_id, Lead.tenant_id == current_user.tenant_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Lead not found")

    activity = LeadActivity(
        tenant_id=current_user.tenant_id,
        lead_id=lead_id,
        user_id=current_user.id,
        activity_type=req.activity_type,
        subject=req.subject,
        body=req.body,
        scheduled_at=req.scheduled_at,
    )
    db.add(activity)
    await db.flush()

    # Update first response time
    lead_result = await db.execute(select(Lead).where(Lead.id == lead_id))
    lead = lead_result.scalar_one()
    if lead.first_responded_at is None and lead.assigned_hunter_id:
        lead.first_responded_at = datetime.now(timezone.utc)

    return {"id": str(activity.id), "status": "created"}
