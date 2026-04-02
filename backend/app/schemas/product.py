import uuid
from datetime import date, datetime
from pydantic import BaseModel


class ProductCreate(BaseModel):
    design_code: str | None = None
    product_name: str
    category_id: uuid.UUID | None = None
    occasion: str | None = None
    gender: str | None = None
    description: str | None = None
    unit_of_measure: str | None = None
    image_url: str | None = None
    is_sellable: bool = True
    launch_date: date | None = None
    status: str = "active"


class ProductUpdate(BaseModel):
    product_name: str | None = None
    category_id: uuid.UUID | None = None
    occasion: str | None = None
    gender: str | None = None
    description: str | None = None
    image_url: str | None = None
    is_active: bool | None = None
    is_sellable: bool | None = None
    status: str | None = None


class ProductResponse(BaseModel):
    id: uuid.UUID
    design_code: str | None = None
    product_name: str
    category_id: uuid.UUID | None = None
    occasion: str | None = None
    gender: str | None = None
    description: str | None = None
    image_url: str | None = None
    is_active: bool
    is_sellable: bool
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int


class ProductCategoryCreate(BaseModel):
    name: str
    parent_category_id: uuid.UUID | None = None


class ProductCategoryResponse(BaseModel):
    id: uuid.UUID
    name: str
    parent_category_id: uuid.UUID | None = None
    is_active: bool

    model_config = {"from_attributes": True}
