import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.pricing import PriceList, PriceListItem, DiscountRule
from app.api.deps import get_current_user, require_role
from app.core.audit import log_audit
from app.schemas.pricing import (
    PriceListCreate, PriceListResponse,
    DiscountRuleCreate, DiscountRuleResponse,
)

router = APIRouter(prefix="/pricing", tags=["Pricing"])


@router.get("/price-lists")
async def list_price_lists(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(PriceList).where(PriceList.tenant_id == current_user.tenant_id).order_by(PriceList.effective_from.desc())
    )
    return [PriceListResponse.model_validate(p) for p in result.scalars().all()]


@router.post("/price-lists", response_model=PriceListResponse)
async def create_price_list(
    req: PriceListCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    pl = PriceList(
        tenant_id=current_user.tenant_id,
        name=req.name,
        currency=req.currency,
        effective_from=req.effective_from,
        effective_to=req.effective_to,
        is_default=req.is_default,
        created_by=current_user.id,
    )
    db.add(pl)
    await db.flush()
    await db.refresh(pl)
    return PriceListResponse.model_validate(pl)


@router.get("/discount-rules")
async def list_discount_rules(
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    query = select(DiscountRule).where(DiscountRule.tenant_id == current_user.tenant_id)
    if active_only:
        query = query.where(DiscountRule.is_active == True)
    result = await db.execute(query.order_by(DiscountRule.priority.desc()))
    return [DiscountRuleResponse.model_validate(r) for r in result.scalars().all()]


@router.post("/discount-rules", response_model=DiscountRuleResponse)
async def create_discount_rule(
    req: DiscountRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    rule = DiscountRule(
        tenant_id=current_user.tenant_id,
        name=req.name,
        rule_type=req.rule_type,
        scope_type=req.scope_type,
        scope_reference_id=req.scope_reference_id,
        conditions=req.conditions,
        discount_type=req.discount_type,
        discount_value=req.discount_value,
        max_discount_pct=req.max_discount_pct,
        requires_approval_above_pct=req.requires_approval_above_pct,
        effective_from=req.effective_from,
        effective_to=req.effective_to,
        priority=req.priority,
        is_stackable=req.is_stackable,
        created_by=current_user.id,
    )
    db.add(rule)
    await db.flush()
    await db.refresh(rule)
    await log_audit(db, current_user.tenant_id, current_user.id, "create", "discount_rule", rule.id)
    return DiscountRuleResponse.model_validate(rule)


@router.put("/discount-rules/{rule_id}")
async def update_discount_rule(
    rule_id: uuid.UUID,
    req: DiscountRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(DiscountRule).where(DiscountRule.id == rule_id, DiscountRule.tenant_id == current_user.tenant_id)
    )
    rule = result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="Discount rule not found")

    for field in ["name", "rule_type", "conditions", "discount_type", "discount_value",
                  "max_discount_pct", "requires_approval_above_pct", "effective_from",
                  "effective_to", "priority", "is_stackable"]:
        setattr(rule, field, getattr(req, field))

    await db.refresh(rule)
    return DiscountRuleResponse.model_validate(rule)
