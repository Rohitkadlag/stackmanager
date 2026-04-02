import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, String, Text, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB, INET
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base, TenantMixin


class AuditLog(Base, TenantMixin):
    """Append-only audit log. No UPDATE or DELETE should ever be performed."""
    __tablename__ = "audit_log"
    __table_args__ = (
        Index("idx_audit_log_entity", "tenant_id", "entity_type", "entity_id"),
        Index("idx_audit_log_user", "tenant_id", "user_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    old_values: Mapped[dict | None] = mapped_column(JSONB)
    new_values: Mapped[dict | None] = mapped_column(JSONB)
    ip_address: Mapped[str | None] = mapped_column(String(45))
    user_agent: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class Comment(Base, TenantMixin):
    """Generic comments on any entity."""
    __tablename__ = "comments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    entity_type: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    comment_type: Mapped[str] = mapped_column(String(30), default="note")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class PerformanceSnapshot(Base, TenantMixin):
    """Pre-computed Hunter performance metrics."""
    __tablename__ = "performance_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hunter_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("hunters.id"), nullable=False)
    period_type: Mapped[str] = mapped_column(String(20), nullable=False)
    period_start: Mapped[datetime] = mapped_column(nullable=False)
    period_end: Mapped[datetime] = mapped_column(nullable=False)
    leads_assigned: Mapped[int] = mapped_column(default=0)
    leads_contacted: Mapped[int] = mapped_column(default=0)
    leads_qualified: Mapped[int] = mapped_column(default=0)
    leads_won: Mapped[int] = mapped_column(default=0)
    leads_lost: Mapped[int] = mapped_column(default=0)
    total_revenue: Mapped[float] = mapped_column(default=0)
    avg_deal_size: Mapped[float] = mapped_column(default=0)
    avg_response_time_hours: Mapped[float | None] = mapped_column()
    sla_compliance_pct: Mapped[float | None] = mapped_column()
    conversion_rate_pct: Mapped[float | None] = mapped_column()
    order_rejection_rate: Mapped[float | None] = mapped_column()
    discount_usage_avg_pct: Mapped[float | None] = mapped_column()
    stale_lead_ratio: Mapped[float | None] = mapped_column()
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
