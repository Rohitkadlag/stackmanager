import uuid
from datetime import date
from sqlalchemy import String, Boolean, Numeric, Text, Date, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TenantMixin, TimestampMixin


class ProductCategory(Base, TenantMixin, TimestampMixin):
    __tablename__ = "product_categories"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    parent_category_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("product_categories.id"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    products = relationship("Product", back_populates="category")


class Product(Base, TenantMixin, TimestampMixin):
    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    design_code: Mapped[str | None] = mapped_column(String(50))
    product_name: Mapped[str] = mapped_column(String(255), nullable=False)
    category_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("product_categories.id"))
    occasion: Mapped[str | None] = mapped_column(String(100))
    gender: Mapped[str | None] = mapped_column(String(20))
    description: Mapped[str | None] = mapped_column(Text)
    unit_of_measure: Mapped[str | None] = mapped_column(String(20))
    image_url: Mapped[str | None] = mapped_column(String(500))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_sellable: Mapped[bool] = mapped_column(Boolean, default=True)
    launch_date: Mapped[date | None] = mapped_column(Date)
    discontinue_date: Mapped[date | None] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="active")
    created_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))

    category = relationship("ProductCategory", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    stone_details = relationship("ProductStoneDetail", back_populates="product", cascade="all, delete-orphan")


class ProductVariant(Base, TenantMixin, TimestampMixin):
    __tablename__ = "product_variants"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    variant_sku: Mapped[str] = mapped_column(String(50), nullable=False)
    product_description: Mapped[str | None] = mapped_column(Text)
    karat: Mapped[str | None] = mapped_column(String(10))
    metal_type: Mapped[str | None] = mapped_column(String(50))
    gross_weight_gm: Mapped[float | None] = mapped_column(Numeric(10, 3))
    metal_weight_gm: Mapped[float | None] = mapped_column(Numeric(10, 3))
    finding_weight_gm: Mapped[float | None] = mapped_column(Numeric(10, 3))
    gold_rate_per_gm: Mapped[float | None] = mapped_column(Numeric(12, 2))
    gold_amount: Mapped[float | None] = mapped_column(Numeric(15, 2))
    diamond_quality: Mapped[str | None] = mapped_column(String(50))
    total_carats: Mapped[float | None] = mapped_column(Numeric(10, 3))
    diamond_amount: Mapped[float | None] = mapped_column(Numeric(15, 2))
    certification: Mapped[str | None] = mapped_column(String(100))
    making_charges: Mapped[float | None] = mapped_column(Numeric(15, 2))
    base_price: Mapped[float | None] = mapped_column(Numeric(15, 2))
    selling_price: Mapped[float | None] = mapped_column(Numeric(15, 2))
    product_type: Mapped[str | None] = mapped_column(String(50))
    labour_charge: Mapped[float | None] = mapped_column(Numeric(15, 2))

    product = relationship("Product", back_populates="variants")


class ProductStoneDetail(Base, TenantMixin, TimestampMixin):
    __tablename__ = "product_stone_details"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    stone_type: Mapped[str | None] = mapped_column(String(50))
    pieces: Mapped[int | None] = mapped_column()
    stone_shape: Mapped[str | None] = mapped_column(String(50))
    carats_total: Mapped[float | None] = mapped_column(Numeric(10, 3))
    pointer_ct_pc: Mapped[float | None] = mapped_column(Numeric(10, 4))
    size_mm: Mapped[str | None] = mapped_column(String(20))
    clarity: Mapped[str | None] = mapped_column(String(20))
    color: Mapped[str | None] = mapped_column(String(20))
    cut: Mapped[str | None] = mapped_column(String(20))
    quality_label: Mapped[str | None] = mapped_column(String(50))
    setting_type: Mapped[str | None] = mapped_column(String(50))
    rate_per_carat: Mapped[float | None] = mapped_column(Numeric(12, 2))
    diamond_amount: Mapped[float | None] = mapped_column(Numeric(15, 2))

    product = relationship("Product", back_populates="stone_details")
