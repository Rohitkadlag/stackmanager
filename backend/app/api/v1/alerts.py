from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.db.engine import get_db
from app.db.models.user import User, Hunter
from app.db.models.lead import Lead, LeadAssignment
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

    sla_breaches = []
    stale_leads = []
    overdue_approvals = []
    high_discount_alerts = []
    unassigned_alerts = []

    # 1. SLA Breached leads (unassigned past deadline)
    sla_breach_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.assigned_hunter_id.is_(None),
            Lead.assignment_sla_deadline < now,
            Lead.stage != "lost",
        ).order_by(Lead.assignment_sla_deadline.asc()).limit(50)
    )
    for lead in sla_breach_q.scalars().all():
        hours_overdue = 0
        if lead.assignment_sla_deadline:
            diff = now - lead.assignment_sla_deadline.replace(tzinfo=timezone.utc) if lead.assignment_sla_deadline.tzinfo is None else now - lead.assignment_sla_deadline
            hours_overdue = diff.total_seconds() / 3600
        sla_breaches.append({
            "lead_id": str(lead.id),
            "company_name": lead.company_name or lead.contact_name,
            "hunter_name": None,
            "sla_type": "assignment",
            "deadline": lead.assignment_sla_deadline.isoformat() if lead.assignment_sla_deadline else None,
            "hours_overdue": round(hours_overdue, 1),
            "severity": "critical" if hours_overdue > 24 else "warning",
        })

    # 1b. First response SLA breaches (assigned but not responded)
    first_resp_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.assigned_hunter_id.isnot(None),
            Lead.first_response_sla_deadline < now,
            Lead.first_responded_at.is_(None),
            Lead.stage.notin_(["won", "lost"]),
        ).order_by(Lead.first_response_sla_deadline.asc()).limit(20)
    )
    for lead in first_resp_q.scalars().all():
        hours_overdue = 0
        if lead.first_response_sla_deadline:
            dl = lead.first_response_sla_deadline
            if dl.tzinfo is None:
                dl = dl.replace(tzinfo=timezone.utc)
            diff = now - dl
            hours_overdue = diff.total_seconds() / 3600
        sla_breaches.append({
            "lead_id": str(lead.id),
            "company_name": lead.company_name or lead.contact_name,
            "hunter_name": None,
            "sla_type": "first_response",
            "deadline": lead.first_response_sla_deadline.isoformat() if lead.first_response_sla_deadline else None,
            "hours_overdue": round(hours_overdue, 1),
            "severity": "critical" if hours_overdue > 12 else "warning",
        })

    # 2. Stale leads (no update in 7 days)
    stale_cutoff = now - timedelta(days=7)
    stale_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.stage.notin_(["won", "lost"]),
            Lead.assigned_hunter_id.isnot(None),
            Lead.updated_at < stale_cutoff,
        ).order_by(Lead.updated_at.asc()).limit(50)
    )
    for lead in stale_q.scalars().all():
        days_stale = 0
        if lead.updated_at:
            ua = lead.updated_at
            if ua.tzinfo is None:
                ua = ua.replace(tzinfo=timezone.utc)
            days_stale = (now - ua).days
        stale_leads.append({
            "lead_id": str(lead.id),
            "company_name": lead.company_name or lead.contact_name,
            "stage": lead.stage,
            "hunter_name": None,
            "days_stale": days_stale,
            "priority": lead.priority,
            "estimated_value": float(lead.estimated_value or 0),
        })

    # 3. Pending approvals older than 24h
    approval_cutoff = now - timedelta(hours=24)
    pending_q = await db.execute(
        select(Approval).where(
            Approval.tenant_id == tid,
            Approval.status == "pending",
            Approval.created_at < approval_cutoff,
        ).order_by(Approval.created_at.asc()).limit(50)
    )
    for appr in pending_q.scalars().all():
        ca = appr.created_at
        if ca and ca.tzinfo is None:
            ca = ca.replace(tzinfo=timezone.utc)
        days_pending = (now - ca).days if ca else 0
        overdue_approvals.append({
            "approval_id": str(appr.id),
            "entity_type": appr.entity_type,
            "entity_id": str(appr.entity_id),
            "order_number": None,
            "requested_by": str(appr.requested_by) if appr.requested_by else None,
            "days_pending": days_pending,
            "severity": "critical" if days_pending >= 3 else "warning",
        })

    # 4. High discount orders (> 15%) pending approval
    high_disc_q = await db.execute(
        select(Order).where(
            Order.tenant_id == tid,
            Order.status == "pending_approval",
            Order.discount_pct > 15,
        ).limit(20)
    )
    for order in high_disc_q.scalars().all():
        high_discount_alerts.append({
            "order_id": str(order.id),
            "order_number": order.order_number,
            "discount_pct": float(order.discount_pct or 0),
            "total_amount": float(order.total_amount or 0),
            "hunter_id": str(order.hunter_id) if order.hunter_id else None,
            "severity": "warning",
        })

    # 5. Unassigned leads > 2 hours old
    unassigned_cutoff = now - timedelta(hours=2)
    unassigned_q = await db.execute(
        select(Lead).where(
            Lead.tenant_id == tid,
            Lead.assigned_hunter_id.is_(None),
            Lead.stage != "lost",
            Lead.created_at < unassigned_cutoff,
        ).order_by(Lead.created_at.asc()).limit(30)
    )
    for lead in unassigned_q.scalars().all():
        ca = lead.created_at
        if ca and ca.tzinfo is None:
            ca = ca.replace(tzinfo=timezone.utc)
        hours_waiting = (now - ca).total_seconds() / 3600 if ca else 0
        unassigned_alerts.append({
            "lead_id": str(lead.id),
            "company_name": lead.company_name or lead.contact_name,
            "priority": lead.priority,
            "hours_waiting": round(hours_waiting, 1),
            "source": lead.source,
            "severity": "critical" if hours_waiting > 4 else "warning",
        })

    result = {
        "sla_breaches": sla_breaches,
        "stale_leads": stale_leads,
        "overdue_approvals": overdue_approvals,
        "high_discount_alerts": high_discount_alerts,
        "unassigned_alerts": unassigned_alerts,
        "summary": {
            "sla_breaches": len(sla_breaches),
            "stale_leads": len(stale_leads),
            "overdue_approvals": len(overdue_approvals),
            "high_discount_alerts": len(high_discount_alerts),
            "unassigned_alerts": len(unassigned_alerts),
            "total": len(sla_breaches) + len(stale_leads) + len(overdue_approvals) + len(high_discount_alerts) + len(unassigned_alerts),
        },
    }

    return result
