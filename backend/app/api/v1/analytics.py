from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.lead import Lead
from app.db.models.order import Order, OrderLine
from app.db.models.product import Product
from app.db.models.territory import Territory
from app.api.deps import get_current_user, require_role
from app.schemas.analytics import PipelineAnalytics, ProductAnalyticsResponse, TerritoryAnalyticsResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/pipeline", response_model=PipelineAnalytics)
async def get_pipeline_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id
    stages_q = await db.execute(
        select(Lead.stage, func.count(), func.coalesce(func.sum(Lead.estimated_value), 0)).where(
            Lead.tenant_id == tid
        ).group_by(Lead.stage)
    )
    stages = [{"stage": r[0], "count": r[1], "value": float(r[2])} for r in stages_q.all()]
    total_value = sum(s["value"] for s in stages)

    total_leads = sum(s["count"] for s in stages)
    won = next((s["count"] for s in stages if s["stage"] == "won"), 0)
    conversion = round(won / total_leads * 100, 1) if total_leads > 0 else 0

    return PipelineAnalytics(stages=stages, total_value=total_value, conversion_rate=conversion)


@router.get("/products", response_model=ProductAnalyticsResponse)
async def get_product_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    # Top selling by order line count
    top_q = await db.execute(
        select(
            OrderLine.product_id,
            func.count().label("order_count"),
            func.coalesce(func.sum(OrderLine.quantity), 0).label("total_qty"),
        ).join(Order, Order.id == OrderLine.order_id).where(
            Order.tenant_id == tid, Order.status == "approved"
        ).group_by(OrderLine.product_id).order_by(func.count().desc()).limit(10)
    )
    top_selling = [{"product_id": str(r[0]) if r[0] else None, "order_count": r[1], "total_qty": r[2]} for r in top_q.all()]

    return ProductAnalyticsResponse(top_selling=top_selling)


@router.get("/territories", response_model=TerritoryAnalyticsResponse)
async def get_territory_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    sales_q = await db.execute(
        select(
            Lead.territory_id,
            func.count().label("lead_count"),
            func.coalesce(func.sum(Lead.estimated_value), 0).label("total_value"),
        ).where(Lead.tenant_id == tid, Lead.territory_id.isnot(None)).group_by(Lead.territory_id)
    )
    sales_by_territory = [
        {"territory_id": str(r[0]), "lead_count": r[1], "total_value": float(r[2])}
        for r in sales_q.all()
    ]

    return TerritoryAnalyticsResponse(sales_by_territory=sales_by_territory)


@router.get("/hunters")
async def get_hunter_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    hunter_stats = await db.execute(
        select(
            Lead.assigned_hunter_id,
            func.count().label("total"),
            func.count().filter(Lead.stage == "won").label("won"),
            func.count().filter(Lead.stage == "lost").label("lost"),
            func.coalesce(func.sum(Lead.estimated_value).filter(Lead.stage == "won"), 0).label("revenue"),
        ).where(
            Lead.tenant_id == tid, Lead.assigned_hunter_id.isnot(None)
        ).group_by(Lead.assigned_hunter_id)
    )

    return [
        {
            "hunter_id": str(r[0]),
            "total_leads": r[1],
            "won": r[2],
            "lost": r[3],
            "revenue": float(r[4]),
            "conversion_rate": round(r[2] / r[1] * 100, 1) if r[1] > 0 else 0,
        }
        for r in hunter_stats.all()
    ]
