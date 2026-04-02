from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.lead import Lead
from app.db.models.approval import Approval
from app.db.models.order import Order
from app.api.deps import get_current_user, require_role

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("/")
async def get_alerts(
    severity: str | None = None,
    category: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    tid = current_user.tenant_id
    now = datetime.now(timezone.utc)
    alerts = []

    # 1. SLA Breached leads (unassigned past deadline)
    sla_breach_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.assigned_hunter_id.is_(None),
            Lead.assignment_sla_deadline < now,
            Lead.stage != "lost",
        ).limit(50)
    )
    for lead in sla_breach_q.scalars().all():
        alerts.append({
            "type": "sla_breach",
            "severity": "critical",
            "title": f"Lead '{lead.contact_name}' has breached assignment SLA",
            "entity_type": "lead",
            "entity_id": str(lead.id),
            "created_at": (lead.assignment_sla_deadline or lead.created_at).isoformat(),
        })

    # 2. Stale leads (no update in 7 days)
    stale_cutoff = now - timedelta(days=7)
    stale_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.stage.notin_(["won", "lost"]),
            Lead.assigned_hunter_id.isnot(None),
            Lead.updated_at < stale_cutoff,
        ).limit(50)
    )
    for lead in stale_q.scalars().all():
        alerts.append({
            "type": "stale_lead",
            "severity": "warning",
            "title": f"Lead '{lead.contact_name}' has been inactive for 7+ days",
            "entity_type": "lead",
            "entity_id": str(lead.id),
            "created_at": lead.updated_at.isoformat() if lead.updated_at else None,
        })

    # 3. Pending approvals older than 24h
    approval_cutoff = now - timedelta(hours=24)
    pending_q = await db.execute(
        select(Approval).where(
            Approval.tenant_id == tid,
            Approval.status == "pending",
            Approval.created_at < approval_cutoff,
        ).limit(50)
    )
    for appr in pending_q.scalars().all():
        alerts.append({
            "type": "overdue_approval",
            "severity": "warning",
            "title": f"Approval pending for 24+ hours ({appr.entity_type})",
            "entity_type": "approval",
            "entity_id": str(appr.id),
            "created_at": appr.created_at.isoformat() if appr.created_at else None,
        })

    # Filter by severity/category
    if severity:
        alerts = [a for a in alerts if a["severity"] == severity]
    if category:
        alerts = [a for a in alerts if a["type"] == category]

    alerts.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"alerts": alerts, "total": len(alerts)}
