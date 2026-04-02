import uuid
from datetime import datetime
from pydantic import BaseModel


class LeadCreate(BaseModel):
    source: str
    source_reference: str | None = None
    company_name: str | None = None
    contact_name: str
    contact_email: str | None = None
    contact_phone: str | None = None
    location_city: str | None = None
    location_state: str | None = None
    priority: str = "medium"
    estimated_value: float | None = None
    product_interest: list = []
    territory_id: uuid.UUID | None = None
    store_id: uuid.UUID | None = None
    notes: str | None = None
    tags: list = []


class LeadUpdate(BaseModel):
    company_name: str | None = None
    contact_name: str | None = None
    contact_email: str | None = None
    contact_phone: str | None = None
    location_city: str | None = None
    location_state: str | None = None
    priority: str | None = None
    estimated_value: float | None = None
    product_interest: list | None = None
    notes: str | None = None
    tags: list | None = None


class LeadStageUpdate(BaseModel):
    stage: str
    reason: str | None = None


class LeadAssignRequest(BaseModel):
    hunter_id: uuid.UUID
    reason: str | None = None
    priority: str | None = None
    follow_up_sla: int | None = None


class BulkAssignRequest(BaseModel):
    lead_ids: list[uuid.UUID]
    hunter_id: uuid.UUID
    reason: str | None = None


class LeadReassignRequest(BaseModel):
    new_hunter_id: uuid.UUID
    reason: str
    transfer_mode: str = "full"  # full, shared, temporary


class LeadActivityCreate(BaseModel):
    activity_type: str
    subject: str | None = None
    body: str | None = None
    scheduled_at: datetime | None = None


class LeadResponse(BaseModel):
    id: uuid.UUID
    source: str
    source_reference: str | None = None
    company_name: str | None = None
    contact_name: str
    contact_email: str | None = None
    contact_phone: str | None = None
    location_city: str | None = None
    location_state: str | None = None
    stage: str
    priority: str
    estimated_value: float | None = None
    currency: str
    product_interest: list
    assigned_hunter_id: uuid.UUID | None = None
    assigned_at: datetime | None = None
    assignment_sla_deadline: datetime | None = None
    first_response_sla_deadline: datetime | None = None
    first_responded_at: datetime | None = None
    duplicate_flag: bool
    notes: str | None = None
    tags: list
    territory_id: uuid.UUID | None = None
    store_id: uuid.UUID | None = None
    customer_id: uuid.UUID | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LeadListResponse(BaseModel):
    items: list[LeadResponse]
    total: int
    page: int
    page_size: int
