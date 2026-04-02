import uuid
from datetime import date, datetime
from pydantic import BaseModel


class OrderResponse(BaseModel):
    id: uuid.UUID
    order_number: str
    order_date: date
    customer_id: uuid.UUID
    hunter_id: uuid.UUID | None = None
    store_id: uuid.UUID | None = None
    territory_id: uuid.UUID | None = None
    order_type: str
    status: str
    total_amount: float | None = None
    total_discount: float | None = None
    discount_pct: float | None = None
    currency: str
    submitted_at: datetime | None = None
    approved_at: datetime | None = None
    rejected_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    items: list[OrderResponse]
    total: int
    page: int
    page_size: int


class ApprovalActionRequest(BaseModel):
    action: str  # approve, reject, rework, escalate
    notes: str | None = None
    escalate_to: uuid.UUID | None = None


class ApprovalResponse(BaseModel):
    id: uuid.UUID
    entity_type: str
    entity_id: uuid.UUID
    status: str
    requested_by: uuid.UUID
    assigned_to: uuid.UUID | None = None
    decided_by: uuid.UUID | None = None
    decided_at: datetime | None = None
    decision_notes: str | None = None
    rework_instructions: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApprovalListResponse(BaseModel):
    items: list[ApprovalResponse]
    total: int
    page: int
    page_size: int
