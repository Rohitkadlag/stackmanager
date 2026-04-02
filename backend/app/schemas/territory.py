import uuid
from datetime import date, datetime
from pydantic import BaseModel


class TerritoryCreate(BaseModel):
    name: str
    code: str | None = None
    region: str | None = None
    parent_territory_id: uuid.UUID | None = None


class TerritoryResponse(BaseModel):
    id: uuid.UUID
    name: str
    code: str | None = None
    region: str | None = None
    parent_territory_id: uuid.UUID | None = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class StoreCreate(BaseModel):
    territory_id: uuid.UUID | None = None
    name: str
    code: str | None = None
    channel: str | None = None
    address: str | None = None
    city: str | None = None
    state: str | None = None


class StoreResponse(BaseModel):
    id: uuid.UUID
    territory_id: uuid.UUID | None = None
    name: str
    code: str | None = None
    channel: str | None = None
    city: str | None = None
    state: str | None = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TerritoryAssignRequest(BaseModel):
    territory_id: uuid.UUID
    hunter_id: uuid.UUID
    ownership_type: str = "exclusive"
    effective_from: date


class StoreAssignRequest(BaseModel):
    store_id: uuid.UUID
    hunter_id: uuid.UUID
    ownership_type: str = "exclusive"
    effective_from: date


class AccountAssignRequest(BaseModel):
    customer_id: uuid.UUID
    hunter_id: uuid.UUID
    ownership_type: str = "exclusive"
    effective_from: date
