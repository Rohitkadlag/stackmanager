import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.order import Order, OrderLine, OrderLineGold, OrderLineDiamond, OrderLinePricing
from app.api.deps import get_current_user, require_role
from app.schemas.order import OrderResponse, OrderListResponse

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("/", response_model=OrderListResponse)
async def list_orders(
    status: str | None = None,
    hunter_id: uuid.UUID | None = None,
    customer_id: uuid.UUID | None = None,
    order_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Order).where(Order.tenant_id == current_user.tenant_id)
    if status:
        query = query.where(Order.status == status)
    if hunter_id:
        query = query.where(Order.hunter_id == hunter_id)
    if customer_id:
        query = query.where(Order.customer_id == customer_id)
    if order_type:
        query = query.where(Order.order_type == order_type)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    items = [OrderResponse.model_validate(r) for r in result.scalars().all()]

    return OrderListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/{order_id}")
async def get_order_detail(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order).where(
            Order.id == order_id, Order.tenant_id == current_user.tenant_id
        ).options(
            selectinload(Order.lines).selectinload(OrderLine.gold_detail),
            selectinload(Order.lines).selectinload(OrderLine.diamond_details),
            selectinload(Order.lines).selectinload(OrderLine.pricing),
            selectinload(Order.customer),
            selectinload(Order.payment),
        )
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    lines = []
    for line in order.lines:
        line_data = {
            "id": str(line.id),
            "product_id": str(line.product_id) if line.product_id else None,
            "variant_sku": line.variant_sku,
            "quantity": line.quantity,
            "item_status": line.item_status,
            "gold": None,
            "diamonds": [],
            "pricing": None,
        }
        if line.gold_detail:
            g = line.gold_detail
            line_data["gold"] = {
                "gold_kt": g.gold_kt,
                "gold_rate_per_gm": float(g.gold_rate_per_gm or 0),
                "metal_weight_per_unit": float(g.metal_weight_per_unit or 0),
                "gross_weight_per_unit": float(g.gross_weight_per_unit or 0),
                "gold_amount_per_unit": float(g.gold_amount_per_unit or 0),
                "gold_colour": g.gold_colour,
            }
        for d in line.diamond_details:
            line_data["diamonds"].append({
                "diamond_id": d.diamond_id,
                "shape": d.shape,
                "quality": d.quality,
                "size_mm": d.size_mm,
                "pieces_per_unit": d.pieces_per_unit,
                "carats_per_unit": float(d.carats_per_unit or 0),
                "rate_per_carat": float(d.rate_per_carat or 0),
                "diamond_amount_per_unit": float(d.diamond_amount_per_unit or 0),
            })
        if line.pricing:
            p = line.pricing
            line_data["pricing"] = {
                "gold_amount_per_unit": float(p.gold_amount_per_unit or 0),
                "making_charges_per_unit": float(p.making_charges_per_unit or 0),
                "diamond_amount_per_unit": float(p.diamond_amount_per_unit or 0),
                "base_price_per_unit": float(p.base_price_per_unit or 0),
                "margin_pct": float(p.margin_pct or 0),
                "selling_price_per_unit": float(p.selling_price_per_unit or 0),
                "line_total": float(p.line_total or 0),
            }
        lines.append(line_data)

    customer_data = None
    if order.customer:
        c = order.customer
        customer_data = {
            "id": str(c.id),
            "customer_name": c.customer_name,
            "customer_type": c.customer_type,
            "city": c.city,
            "phone": c.phone,
            "email": c.email,
            "credit_limit": float(c.credit_limit or 0),
            "outstanding_balance": float(c.outstanding_balance or 0),
        }

    payment_data = None
    if order.payment:
        pay = order.payment
        payment_data = {
            "payment_status": pay.payment_status,
            "paid_amount": float(pay.paid_amount or 0),
            "due_amount": float(pay.due_amount or 0),
            "payment_method": pay.payment_method,
        }

    return {
        "id": str(order.id),
        "order_number": order.order_number,
        "order_date": order.order_date.isoformat(),
        "order_type": order.order_type,
        "status": order.status,
        "total_amount": float(order.total_amount or 0),
        "total_discount": float(order.total_discount or 0),
        "discount_pct": float(order.discount_pct or 0) if order.discount_pct else None,
        "currency": order.currency,
        "customer": customer_data,
        "lines": lines,
        "payment": payment_data,
        "submitted_at": order.submitted_at.isoformat() if order.submitted_at else None,
        "approved_at": order.approved_at.isoformat() if order.approved_at else None,
    }
