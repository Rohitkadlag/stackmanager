import uuid
from datetime import datetime
from pydantic import BaseModel


class HunterResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str | None = None
    email: str | None = None
    manager_id: uuid.UUID | None = None
    employee_code: str | None = None
    base_city: str | None = None
    specializations: list = []
    max_active_leads: int
    is_available: bool
    capacity_limit: int | None = None
    active_leads_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class HunterListResponse(BaseModel):
    items: list[HunterResponse]
    total: int
    page: int
    page_size: int


class HunterPerformanceResponse(BaseModel):
    hunter_id: uuid.UUID
    full_name: str | None = None
    leads_assigned: int = 0
    leads_won: int = 0
    leads_lost: int = 0
    conversion_rate_pct: float | None = None
    total_revenue: float = 0
    avg_deal_size: float = 0
    avg_response_time_hours: float | None = None
    sla_compliance_pct: float | None = None
    order_rejection_rate: float | None = None


class HunterCreateRequest(BaseModel):
    user_id: uuid.UUID
    manager_id: uuid.UUID | None = None
    employee_code: str | None = None
    base_city: str | None = None
    specializations: list = []
    max_active_leads: int = 50
