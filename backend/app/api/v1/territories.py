import uuid
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.territory import Territory, Store, TerritoryAssignment, StoreAssignment, AccountAssignment
from app.api.deps import get_current_user, require_role
from app.core.audit import log_audit
from app.schemas.territory import (
    TerritoryCreate, TerritoryResponse, StoreCreate, StoreResponse,
    TerritoryAssignRequest, StoreAssignRequest, AccountAssignRequest,
)

router = APIRouter(prefix="/territories", tags=["Territories"])


@router.get("/")
async def list_territories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Territory).where(Territory.tenant_id == current_user.tenant_id).order_by(Territory.name)
    )
    return [TerritoryResponse.model_validate(t) for t in result.scalars().all()]


@router.post("/", response_model=TerritoryResponse)
async def create_territory(
    req: TerritoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    territory = Territory(
        tenant_id=current_user.tenant_id,
        name=req.name,
        code=req.code,
        region=req.region,
        parent_territory_id=req.parent_territory_id,
    )
    db.add(territory)
    await db.flush()
    await db.refresh(territory)
    await log_audit(db, current_user.tenant_id, current_user.id, "create", "territory", territory.id)
    return TerritoryResponse.model_validate(territory)


@router.get("/stores")
async def list_stores(
    territory_id: uuid.UUID | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Store).where(Store.tenant_id == current_user.tenant_id)
    if territory_id:
        query = query.where(Store.territory_id == territory_id)
    result = await db.execute(query.order_by(Store.name))
    return [StoreResponse.model_validate(s) for s in result.scalars().all()]


@router.post("/stores", response_model=StoreResponse)
async def create_store(
    req: StoreCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    store = Store(
        tenant_id=current_user.tenant_id,
        territory_id=req.territory_id,
        name=req.name,
        code=req.code,
        channel=req.channel,
        address=req.address,
        city=req.city,
        state=req.state,
    )
    db.add(store)
    await db.flush()
    await db.refresh(store)
    return StoreResponse.model_validate(store)


@router.post("/assign-territory")
async def assign_territory(
    req: TerritoryAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    # Check for conflicts
    if req.ownership_type == "exclusive":
        existing = await db.execute(
            select(TerritoryAssignment).where(
                TerritoryAssignment.territory_id == req.territory_id,
                TerritoryAssignment.tenant_id == current_user.tenant_id,
                TerritoryAssignment.ownership_type == "exclusive",
                TerritoryAssignment.effective_to.is_(None),
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Territory already has an exclusive assignment. Remove it first.")

    assignment = TerritoryAssignment(
        tenant_id=current_user.tenant_id,
        territory_id=req.territory_id,
        hunter_id=req.hunter_id,
        ownership_type=req.ownership_type,
        effective_from=req.effective_from,
        assigned_by=current_user.id,
    )
    db.add(assignment)
    await db.flush()
    await log_audit(db, current_user.tenant_id, current_user.id, "assign", "territory", req.territory_id,
                    new_values={"hunter_id": str(req.hunter_id)})
    return {"status": "assigned"}


@router.post("/assign-store")
async def assign_store(
    req: StoreAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    assignment = StoreAssignment(
        tenant_id=current_user.tenant_id,
        store_id=req.store_id,
        hunter_id=req.hunter_id,
        ownership_type=req.ownership_type,
        effective_from=req.effective_from,
        assigned_by=current_user.id,
    )
    db.add(assignment)
    await db.flush()
    return {"status": "assigned"}


@router.post("/assign-account")
async def assign_account(
    req: AccountAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    assignment = AccountAssignment(
        tenant_id=current_user.tenant_id,
        customer_id=req.customer_id,
        hunter_id=req.hunter_id,
        ownership_type=req.ownership_type,
        effective_from=req.effective_from,
        assigned_by=current_user.id,
    )
    db.add(assignment)
    await db.flush()
    return {"status": "assigned"}


@router.get("/assignments")
async def get_assignments(
    assignment_type: str = "territory",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    if assignment_type == "territory":
        result = await db.execute(
            select(TerritoryAssignment).where(
                TerritoryAssignment.tenant_id == current_user.tenant_id,
                TerritoryAssignment.effective_to.is_(None),
            )
        )
    elif assignment_type == "store":
        result = await db.execute(
            select(StoreAssignment).where(
                StoreAssignment.tenant_id == current_user.tenant_id,
                StoreAssignment.effective_to.is_(None),
            )
        )
    else:
        result = await db.execute(
            select(AccountAssignment).where(
                AccountAssignment.tenant_id == current_user.tenant_id,
                AccountAssignment.effective_to.is_(None),
            )
        )

    return [
        {
            "id": str(a.id),
            "hunter_id": str(a.hunter_id),
            "ownership_type": a.ownership_type,
            "effective_from": a.effective_from.isoformat(),
        }
        for a in result.scalars().all()
    ]
