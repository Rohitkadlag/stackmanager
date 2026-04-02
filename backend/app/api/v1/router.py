from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.leads import router as leads_router
from app.api.v1.hunters import router as hunters_router
from app.api.v1.orders import router as orders_router
from app.api.v1.approvals import router as approvals_router
from app.api.v1.territories import router as territories_router
from app.api.v1.products import router as products_router
from app.api.v1.pricing import router as pricing_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.alerts import router as alerts_router
from app.api.v1.audit import router as audit_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(leads_router)
api_router.include_router(hunters_router)
api_router.include_router(orders_router)
api_router.include_router(approvals_router)
api_router.include_router(territories_router)
api_router.include_router(products_router)
api_router.include_router(pricing_router)
api_router.include_router(dashboard_router)
api_router.include_router(analytics_router)
api_router.include_router(notifications_router)
api_router.include_router(alerts_router)
api_router.include_router(audit_router)
