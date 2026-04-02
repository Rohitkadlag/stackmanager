import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.order import Order
from app.db.models.approval import Approval, ApprovalComment
from app.api.deps import get_current_user, require_role
from app.core.audit import log_audit
from app.schemas.order import ApprovalActionRequest, ApprovalResponse, ApprovalListResponse

router = APIRouter(prefix="/approvals", tags=["Approvals"])


@router.get("/", response_model=ApprovalListResponse)
async def list_approvals(
    status: str | None = None,
    entity_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    query = select(Approval).where(Approval.tenant_id == current_user.tenant_id)
    if status:
        query = query.where(Approval.status == status)
    else:
        query = query.where(Approval.status == "pending")
    if entity_type:
        query = query.where(Approval.entity_type == entity_type)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(Approval.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    items = [ApprovalResponse.model_validate(r) for r in result.scalars().all()]

    return ApprovalListResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("/{approval_id}/action")
async def take_approval_action(
    approval_id: uuid.UUID,
    req: ApprovalActionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(Approval).where(
            Approval.id == approval_id,
            Approval.tenant_id == current_user.tenant_id,
        )
    )
    approval = result.scalar_one_or_none()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    if approval.status != "pending":
        raise HTTPException(status_code=400, detail=f"Approval is already {approval.status}")

    now = datetime.now(timezone.utc)

    if req.action == "approve":
        approval.status = "approved"
        approval.decided_by = current_user.id
        approval.decided_at = now
        approval.decision_notes = req.notes
        # Update the order status
        if approval.entity_type == "order":
            order_result = await db.execute(select(Order).where(Order.id == approval.entity_id))
            order = order_result.scalar_one_or_none()
            if order:
                order.status = "approved"
                order.approved_at = now

    elif req.action == "reject":
        approval.status = "rejected"
        approval.decided_by = current_user.id
        approval.decided_at = now
        approval.decision_notes = req.notes
        if approval.entity_type == "order":
            order_result = await db.execute(select(Order).where(Order.id == approval.entity_id))
            order = order_result.scalar_one_or_none()
            if order:
                order.status = "rejected"
                order.rejected_at = now

    elif req.action == "rework":
        approval.status = "rework"
        approval.rework_instructions = req.notes
        approval.decided_by = current_user.id
        approval.decided_at = now
        if approval.entity_type == "order":
            order_result = await db.execute(select(Order).where(Order.id == approval.entity_id))
            order = order_result.scalar_one_or_none()
            if order:
                order.status = "rework"

    elif req.action == "escalate":
        approval.status = "escalated"
        approval.escalated_to = req.escalate_to
        approval.escalated_at = now
        approval.decision_notes = req.notes

    else:
        raise HTTPException(status_code=400, detail="Invalid action")

    await log_audit(db, current_user.tenant_id, current_user.id, req.action, "approval", approval.id,
                    new_values={"status": approval.status, "notes": req.notes})

    return {"status": approval.status, "action": req.action}


@router.get("/{approval_id}/comments")
async def get_approval_comments(
    approval_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ApprovalComment).where(
            ApprovalComment.approval_id == approval_id,
            ApprovalComment.tenant_id == current_user.tenant_id,
        ).order_by(ApprovalComment.created_at)
    )
    return [
        {
            "id": str(c.id),
            "user_id": str(c.user_id),
            "comment": c.comment,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in result.scalars().all()
    ]


@router.post("/{approval_id}/comments")
async def add_approval_comment(
    approval_id: uuid.UUID,
    comment: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = ApprovalComment(
        tenant_id=current_user.tenant_id,
        approval_id=approval_id,
        user_id=current_user.id,
        comment=comment,
    )
    db.add(c)
    await db.flush()
    return {"id": str(c.id), "status": "created"}
