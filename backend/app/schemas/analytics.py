from pydantic import BaseModel


class DashboardResponse(BaseModel):
    total_leads: int = 0
    unassigned_leads: int = 0
    sla_breaches: int = 0
    pipeline_value: float = 0
    pending_approvals: int = 0
    leads_won_this_month: int = 0
    revenue_this_month: float = 0
    active_hunters: int = 0
    leads_by_stage: dict = {}
    recent_activities: list = []
    top_hunters: list = []
    stale_leads_count: int = 0


class PipelineAnalytics(BaseModel):
    stages: list[dict] = []
    total_value: float = 0
    conversion_rate: float = 0
    avg_time_in_stage: dict = {}


class ProductAnalyticsResponse(BaseModel):
    top_selling: list[dict] = []
    slow_moving: list[dict] = []
    high_discount: list[dict] = []
    revenue_by_category: list[dict] = []
    trends: list[dict] = []


class TerritoryAnalyticsResponse(BaseModel):
    sales_by_territory: list[dict] = []
    conversion_by_territory: list[dict] = []
    hunter_coverage: list[dict] = []
