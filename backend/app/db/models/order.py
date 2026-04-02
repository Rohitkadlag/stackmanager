import uuid
from datetime import date, datetime
from sqlalchemy import DateTime, String, Numeric, Integer, Text, Date, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TenantMixin, TimestampMixin


class Order(Base, TenantMixin, TimestampMixin):
    __tablename__ = "orders"
    __table_args__ = (
        Index("idx_orders_tenant_status", "tenant_id", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_number: Mapped[str] = mapped_column(String(50), nullable=False)
    order_date: Mapped[date] = mapped_column(Date, nullable=False)
    customer_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("customers.id"), nullable=False)
    hunter_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("hunters.id"))
    store_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("stores.id"))
    territory_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("territories.id"))
    order_type: Mapped[str] = mapped_column(String(30), default="standard")
    status: Mapped[str] = mapped_column(String(30), default="draft")
    total_amount: Mapped[float | None] = mapped_column(Numeric(15, 2))
    total_discount: Mapped[float | None] = mapped_column(Numeric(15, 2), default=0)
    discount_pct: Mapped[float | None] = mapped_column(Numeric(5, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    submission_status: Mapped[str | None] = mapped_column(String(30))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    rejected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    manager_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("sales_managers.id"))
    created_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))

    lines = relationship("OrderLine", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("OrderPayment", back_populates="order", uselist=False)
    customer = relationship("Customer")


class OrderLine(Base, TenantMixin, TimestampMixin):
    __tablename__ = "order_lines"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    product_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("products.id"))
    variant_sku: Mapped[str | None] = mapped_column(String(50))
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    item_status: Mapped[str | None] = mapped_column(String(30))

    order = relationship("Order", back_populates="lines")
    gold_detail = relationship("OrderLineGold", back_populates="order_line", uselist=False)
    diamond_details = relationship("OrderLineDiamond", back_populates="order_line")
    pricing = relationship("OrderLinePricing", back_populates="order_line", uselist=False)


class OrderLineGold(Base, TenantMixin):
    __tablename__ = "order_line_gold"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_line_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("order_lines.id"), nullable=False)
    gold_kt: Mapped[str | None] = mapped_column(String(10))
    gold_rate_per_gm: Mapped[float | None] = mapped_column(Numeric(12, 2))
    metal_weight_per_unit: Mapped[float | None] = mapped_column(Numeric(10, 3))
    finding_per_unit: Mapped[float | None] = mapped_column(Numeric(10, 3))
    gross_weight_per_unit: Mapped[float | None] = mapped_column(Numeric(10, 3))
    gold_amount_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    gold_colour: Mapped[str | None] = mapped_column(String(30))

    order_line = relationship("OrderLine", back_populates="gold_detail")


class OrderLineDiamond(Base, TenantMixin):
    __tablename__ = "order_line_diamonds"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_line_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("order_lines.id"), nullable=False)
    diamond_line_no: Mapped[int | None] = mapped_column(Integer)
    pieces_per_unit: Mapped[int | None] = mapped_column(Integer)
    carats_per_unit: Mapped[float | None] = mapped_column(Numeric(10, 3))
    diamond_amount_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    diamond_id: Mapped[str | None] = mapped_column(String(50))
    pointer: Mapped[float | None] = mapped_column(Numeric(10, 4))
    rate_per_carat: Mapped[float | None] = mapped_column(Numeric(12, 2))
    shape: Mapped[str | None] = mapped_column(String(50))
    quality: Mapped[str | None] = mapped_column(String(50))
    size_mm: Mapped[str | None] = mapped_column(String(20))

    order_line = relationship("OrderLine", back_populates="diamond_details")


class OrderLinePricing(Base, TenantMixin):
    __tablename__ = "order_line_pricing"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_line_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("order_lines.id"), nullable=False)
    gold_amount_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    making_charges_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    diamond_amount_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    base_price_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    margin_pct: Mapped[float | None] = mapped_column(Numeric(5, 2))
    selling_price_per_unit: Mapped[float | None] = mapped_column(Numeric(15, 2))
    final_amount: Mapped[float | None] = mapped_column(Numeric(15, 2))
    line_total: Mapped[float | None] = mapped_column(Numeric(15, 2))

    order_line = relationship("OrderLine", back_populates="pricing")


class OrderPayment(Base, TenantMixin, TimestampMixin):
    __tablename__ = "order_payments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    payment_status: Mapped[str | None] = mapped_column(String(30))
    paid_amount: Mapped[float | None] = mapped_column(Numeric(15, 2), default=0)
    due_amount: Mapped[float | None] = mapped_column(Numeric(15, 2), default=0)
    payment_method: Mapped[str | None] = mapped_column(String(50))
    credit_days: Mapped[int | None] = mapped_column(Integer)
    credit_due_date: Mapped[date | None] = mapped_column(Date)

    order = relationship("Order", back_populates="payment")
