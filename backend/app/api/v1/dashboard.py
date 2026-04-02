from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User, Hunter
from app.db.models.lead import Lead, LeadActivity
from app.db.models.order import Order
from app.db.models.approval import Approval
from app.api.deps import get_current_user, require_role
from app.schemas.analytics import DashboardResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/", response_model=DashboardResponse)
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    # Total leads
    total_leads = (await db.execute(
        select(func.count()).where(Lead.tenant_id == tid)
    )).scalar() or 0

    # Unassigned leads
    unassigned = (await db.execute(
        select(func.count()).where(Lead.tenant_id == tid, Lead.assigned_hunter_id.is_(None), Lead.stage != "lost")
    )).scalar() or 0

    # SLA breaches
    sla_breaches = (await db.execute(
        select(func.count()).where(
            Lead.tenant_id == tid,
            Lead.assigned_hunter_id.is_(None),
            Lead.assignment_sla_deadline < now,
        )
    )).scalar() or 0

    # Pipeline value
    pipeline_value = (await db.execute(
        select(func.coalesce(func.sum(Lead.estimated_value), 0)).where(
            Lead.tenant_id == tid,
            Lead.stage.notin_(["won", "lost"]),
        )
    )).scalar() or 0

    # Pending approvals
    pending_approvals = (await db.execute(
        select(func.count()).where(Approval.tenant_id == tid, Approval.status == "pending")
    )).scalar() or 0

    # Leads won this month
    leads_won = (await db.execute(
        select(func.count()).where(
            Lead.tenant_id == tid, Lead.stage == "won", Lead.won_at >= month_start,
        )
    )).scalar() or 0

    # Revenue this month (from won leads)
    revenue = (await db.execute(
        select(func.coalesce(func.sum(Lead.estimated_value), 0)).where(
            Lead.tenant_id == tid, Lead.stage == "won", Lead.won_at >= month_start,
        )
    )).scalar() or 0

    # Active hunters
    active_hunters = (await db.execute(
        select(func.count()).where(Hunter.tenant_id == tid, Hunter.is_available == True)
    )).scalar() or 0

    # Leads by stage
    stage_counts = await db.execute(
        select(Lead.stage, func.count()).where(Lead.tenant_id == tid).group_by(Lead.stage)
    )
    leads_by_stage = {row[0]: row[1] for row in stage_counts.all()}

    # Stale leads (no activity in 7 days, not won/lost)
    stale_cutoff = now - timedelta(days=7)
    stale_leads = (await db.execute(
        select(func.count()).where(
            Lead.tenant_id == tid,
            Lead.stage.notin_(["won", "lost"]),
            Lead.updated_at < stale_cutoff,
        )
    )).scalar() or 0

    return DashboardResponse(
        total_leads=total_leads,
        unassigned_leads=unassigned,
        sla_breaches=sla_breaches,
        pipeline_value=float(pipeline_value),
        pending_approvals=pending_approvals,
        leads_won_this_month=leads_won,
        revenue_this_month=float(revenue),
        active_hunters=active_hunters,
        leads_by_stage=leads_by_stage,
        stale_leads_count=stale_leads,
    )
