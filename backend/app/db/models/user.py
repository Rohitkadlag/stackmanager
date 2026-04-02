import uuid
from datetime import datetime
from sqlalchemy import DateTime, String, Boolean, Integer, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TenantMixin, TimestampMixin


class User(Base, TenantMixin, TimestampMixin):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("tenant_id", "email", name="uq_users_tenant_email"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)  # admin, sales_director, sales_manager, sales_hunter
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    tenant = relationship("Tenant", back_populates="users")
    manager_profile = relationship("SalesManager", back_populates="user", uselist=False)
    hunter_profile = relationship("Hunter", back_populates="user", uselist=False)


class SalesManager(Base, TenantMixin, TimestampMixin):
    __tablename__ = "sales_managers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    region: Mapped[str | None] = mapped_column(String(100))
    business_unit: Mapped[str | None] = mapped_column(String(100))
    approval_limit: Mapped[float | None] = mapped_column()
    discount_approval_limit: Mapped[float | None] = mapped_column()
    max_hunters: Mapped[int] = mapped_column(Integer, default=20)

    user = relationship("User", back_populates="manager_profile")
    hunters = relationship("Hunter", back_populates="manager")


class Hunter(Base, TenantMixin, TimestampMixin):
    __tablename__ = "hunters"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    manager_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("sales_managers.id"))
    employee_code: Mapped[str | None] = mapped_column(String(50))
    base_city: Mapped[str | None] = mapped_column(String(100))
    specializations: Mapped[dict] = mapped_column(JSONB, default=list, server_default="[]")
    max_active_leads: Mapped[int] = mapped_column(Integer, default=50)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True)
    capacity_limit: Mapped[int | None] = mapped_column(Integer)

    user = relationship("User", back_populates="hunter_profile")
    manager = relationship("SalesManager", back_populates="hunters")
    leads = relationship("Lead", back_populates="assigned_hunter", foreign_keys="Lead.assigned_hunter_id")
