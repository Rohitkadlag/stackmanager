import uuid
from datetime import date, datetime
from pydantic import BaseModel


class PriceListCreate(BaseModel):
    name: str
    currency: str = "INR"
    effective_from: date
    effective_to: date | None = None
    is_default: bool = False


class PriceListResponse(BaseModel):
    id: uuid.UUID
    name: str
    currency: str
    effective_from: date
    effective_to: date | None = None
    is_default: bool
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class DiscountRuleCreate(BaseModel):
    name: str
    rule_type: str
    scope_type: str | None = None
    scope_reference_id: uuid.UUID | None = None
    conditions: dict
    discount_type: str
    discount_value: float
    max_discount_pct: float | None = None
    requires_approval_above_pct: float | None = None
    effective_from: date
    effective_to: date | None = None
    priority: int = 0
    is_stackable: bool = False


class DiscountRuleResponse(BaseModel):
    id: uuid.UUID
    name: str
    rule_type: str
    scope_type: str | None = None
    conditions: dict
    discount_type: str
    discount_value: float
    max_discount_pct: float | None = None
    requires_approval_above_pct: float | None = None
    effective_from: date
    effective_to: date | None = None
    priority: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
