from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, and_, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.db.engine import get_db
from app.db.models.user import User, Hunter
from app.db.models.lead import Lead
from app.db.models.order import Order, OrderLine
from app.db.models.product import Product, ProductCategory
from app.db.models.territory import Territory, Store, TerritoryAssignment
from app.db.models.pricing import DiscountRule
from app.db.models.audit import AuditLog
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
    period_days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id
    since = datetime.now(timezone.utc) - timedelta(days=period_days)

    hunter_stats_q = await db.execute(
        select(
            Lead.assigned_hunter_id,
            func.count().label("total"),
            func.count().filter(Lead.stage == "won").label("won"),
            func.count().filter(Lead.stage == "lost").label("lost"),
            func.count().filter(Lead.stage.notin_(["won", "lost"])).label("active"),
            func.coalesce(func.sum(Lead.estimated_value).filter(Lead.stage == "won"), 0).label("revenue"),
        ).where(
            Lead.tenant_id == tid, Lead.assigned_hunter_id.isnot(None)
        ).group_by(Lead.assigned_hunter_id)
    )
    stats_by_hunter = {str(r[0]): r for r in hunter_stats_q.all()}

    hunters_q = await db.execute(
        select(Hunter).where(Hunter.tenant_id == tid).options(selectinload(Hunter.user))
    )
    hunters = hunters_q.scalars().all()

    result = []
    for h in hunters:
        hid = str(h.id)
        s = stats_by_hunter.get(hid)
        total = s[1] if s else 0
        won = s[2] if s else 0
        lost = s[3] if s else 0
        active = s[4] if s else 0
        revenue = float(s[5]) if s else 0.0

        stale_q = await db.execute(
            select(func.count()).where(
                Lead.assigned_hunter_id == h.id,
                Lead.tenant_id == tid,
                Lead.stage.notin_(["won", "lost"]),
                Lead.updated_at < datetime.now(timezone.utc) - timedelta(days=7),
            )
        )
        stale = (stale_q.scalar() or 0)

        result.append({
            "hunter_id": hid,
            "name": h.user.full_name if h.user else h.employee_code,
            "employee_code": h.employee_code,
            "is_available": h.is_available,
            "max_active_leads": h.max_active_leads,
            "total_leads": total,
            "active_leads": active,
            "won": won,
            "lost": lost,
            "stale_leads": stale,
            "revenue": revenue,
            "conversion_rate": round(won / total * 100, 1) if total > 0 else 0,
            "stale_ratio": round(stale / active * 100, 1) if active > 0 else 0,
        })

    result.sort(key=lambda x: x["revenue"], reverse=True)
    return {"hunters": result, "period_days": period_days}


@router.get("/products")
async def get_product_analytics_enhanced(
    period_days: int = Query(30, ge=1, le=365),
    territory_id: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    total_products = (await db.execute(
        select(func.count()).where(Product.tenant_id == tid)
    )).scalar() or 0
    active_products = (await db.execute(
        select(func.count()).where(Product.tenant_id == tid, Product.is_active == True)
    )).scalar() or 0

    top_q = await db.execute(
        select(
            OrderLine.product_id,
            Product.product_name,
            func.count().label("order_count"),
            func.coalesce(func.sum(OrderLine.quantity), 0).label("total_qty"),
            func.coalesce(func.sum(OrderLine.selling_price * OrderLine.quantity), 0).label("revenue"),
            func.coalesce(func.avg(OrderLine.discount_pct), 0).label("avg_discount"),
        ).join(Order, Order.id == OrderLine.order_id)
        .outerjoin(Product, Product.id == OrderLine.product_id)
        .where(Order.tenant_id == tid, Order.status == "approved")
        .group_by(OrderLine.product_id, Product.product_name)
        .order_by(func.sum(OrderLine.selling_price * OrderLine.quantity).desc())
        .limit(10)
    )
    top_products = [
        {
            "product_id": str(r[0]) if r[0] else None,
            "name": r[1] or "Unknown",
            "order_count": r[2],
            "total_qty": int(r[3]),
            "revenue": float(r[4]),
            "avg_discount_pct": float(r[5]),
        }
        for r in top_q.all()
    ]

    cat_q = await db.execute(
        select(
            ProductCategory.name,
            func.count(Product.id).label("product_count"),
            func.coalesce(func.sum(OrderLine.selling_price * OrderLine.quantity), 0).label("revenue"),
        ).outerjoin(Product, Product.category_id == ProductCategory.id)
        .outerjoin(OrderLine, OrderLine.product_id == Product.id)
        .outerjoin(Order, and_(Order.id == OrderLine.order_id, Order.status == "approved"))
        .where(ProductCategory.tenant_id == tid)
        .group_by(ProductCategory.name)
        .order_by(func.sum(OrderLine.selling_price * OrderLine.quantity).desc())
    )
    category_revenue = [
        {"name": r[0], "product_count": r[1], "revenue": float(r[2])}
        for r in cat_q.all()
    ]

    perf_q = await db.execute(
        select(
            OrderLine.product_id,
            Product.product_name,
            func.count().label("order_count"),
            func.coalesce(func.sum(OrderLine.quantity), 0).label("units_sold"),
            func.coalesce(func.sum(OrderLine.selling_price * OrderLine.quantity), 0).label("revenue"),
            func.coalesce(func.avg(OrderLine.discount_pct), 0).label("avg_discount_pct"),
        ).join(Order, Order.id == OrderLine.order_id)
        .outerjoin(Product, Product.id == OrderLine.product_id)
        .where(Order.tenant_id == tid, Order.status == "approved")
        .group_by(OrderLine.product_id, Product.product_name)
        .order_by(func.sum(OrderLine.selling_price * OrderLine.quantity).desc())
    )
    product_performance = [
        {
            "product_id": str(r[0]) if r[0] else None,
            "name": r[1] or "Unknown",
            "order_count": r[2],
            "units_sold": int(r[3]),
            "revenue": float(r[4]),
            "avg_discount_pct": round(float(r[5]), 1),
        }
        for r in perf_q.all()
    ]

    slow_movers = [p for p in product_performance if p["order_count"] <= 2]
    high_discount = [p for p in product_performance if p["avg_discount_pct"] > 10]

    return {
        "total_products": total_products,
        "active_products": active_products,
        "top_products": top_products,
        "category_revenue": category_revenue,
        "product_performance": product_performance,
        "slow_movers": slow_movers[:10],
        "high_discount_products": high_discount[:10],
    }


@router.get("/territories")
async def get_territory_analytics_enhanced(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    territories_q = await db.execute(
        select(Territory).where(Territory.tenant_id == tid)
    )
    territories = territories_q.scalars().all()

    result = []
    for t in territories:
        leads_q = await db.execute(
            select(
                func.count().label("total"),
                func.count().filter(Lead.stage == "won").label("won"),
                func.coalesce(func.sum(Lead.estimated_value).filter(Lead.stage == "won"), 0).label("revenue"),
            ).where(Lead.territory_id == t.id, Lead.tenant_id == tid)
        )
        r = leads_q.one()
        total = r[0] or 0
        won = r[1] or 0
        revenue = float(r[2] or 0)

        stale_q = await db.execute(
            select(func.count()).where(
                Lead.territory_id == t.id,
                Lead.tenant_id == tid,
                Lead.stage.notin_(["won", "lost"]),
                Lead.updated_at < datetime.now(timezone.utc) - timedelta(days=7),
            )
        )
        stale = stale_q.scalar() or 0

        result.append({
            "territory_id": str(t.id),
            "name": t.name,
            "region": t.region,
            "is_active": t.is_active,
            "total_leads": total,
            "won_leads": won,
            "stale_leads": stale,
            "conversion_rate": round(won / total * 100, 1) if total > 0 else 0,
            "revenue": revenue,
        })

    stores_q = await db.execute(
        select(Store).where(Store.tenant_id == tid)
    )
    stores = stores_q.scalars().all()

    store_result = []
    for s in stores:
        leads_q = await db.execute(
            select(
                func.count().label("total"),
                func.count().filter(Lead.stage == "won").label("won"),
                func.coalesce(func.sum(Lead.estimated_value).filter(Lead.stage == "won"), 0).label("revenue"),
            ).where(Lead.store_id == s.id, Lead.tenant_id == tid)
        )
        r = leads_q.one()
        total = r[0] or 0
        won = r[1] or 0

        store_result.append({
            "store_id": str(s.id),
            "name": s.name,
            "channel": s.channel,
            "total_leads": total,
            "won_leads": won,
            "conversion_rate": round(won / total * 100, 1) if total > 0 else 0,
            "revenue": float(r[2] or 0),
        })

    return {
        "total_territories": len(territories),
        "territories": result,
        "stores": store_result,
    }


@router.get("/discounts")
async def get_discount_analytics(
    period_days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id

    orders_q = await db.execute(
        select(
            func.count().label("total_orders"),
            func.count().filter(Order.total_discount > 0).label("discounted_orders"),
            func.coalesce(func.avg(Order.discount_pct), 0).label("avg_discount_pct"),
            func.coalesce(func.sum(Order.total_discount), 0).label("total_discount_given"),
        ).where(Order.tenant_id == tid, Order.status == "approved")
    )
    ov = orders_q.one()

    by_hunter_q = await db.execute(
        select(
            Order.hunter_id,
            func.count().label("orders"),
            func.coalesce(func.avg(Order.discount_pct), 0).label("avg_discount"),
            func.coalesce(func.sum(Order.total_discount), 0).label("total_discount"),
        ).where(Order.tenant_id == tid, Order.status == "approved", Order.hunter_id.isnot(None))
        .group_by(Order.hunter_id)
        .order_by(func.avg(Order.discount_pct).desc())
    )
    by_hunter = [
        {
            "hunter_id": str(r[0]),
            "orders": r[1],
            "avg_discount_pct": round(float(r[2]), 1),
            "total_discount": float(r[3]),
        }
        for r in by_hunter_q.all()
    ]

    return {
        "total_orders": ov[0] or 0,
        "discounted_orders": ov[1] or 0,
        "avg_discount_pct": round(float(ov[2] or 0), 2),
        "total_discount_given": float(ov[3] or 0),
        "by_hunter": by_hunter,
    }
