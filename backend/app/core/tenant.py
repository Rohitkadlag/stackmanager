import uuid
from contextvars import ContextVar
from sqlalchemy import event
from sqlalchemy.orm import Session
from app.db.base import TenantMixin

# Context variable to store current tenant_id for the request
current_tenant_id: ContextVar[uuid.UUID | None] = ContextVar("current_tenant_id", default=None)


def get_current_tenant_id() -> uuid.UUID:
    tid = current_tenant_id.get()
    if tid is None:
        raise ValueError("No tenant context set")
    return tid


def set_tenant_context(tenant_id: uuid.UUID):
    current_tenant_id.set(tenant_id)


# Auto-set tenant_id on new instances
@event.listens_for(Session, "do_orm_execute")
def _add_tenant_filter(execute_state):
    """Optionally add tenant filtering to all queries at the ORM level."""
    pass  # RLS handled at DB level; this is a hook point for defense-in-depth
