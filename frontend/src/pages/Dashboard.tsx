import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import {
  Users,
  Target,
  TrendingUp,
  AlertTriangle,
  Loader2,
  ArrowRight,
  IndianRupee,
  ShieldCheck,
  Bell,
  Clock,
  Trophy,
  Percent,
  MapPin,
  Package,
  Activity,
} from 'lucide-react'
import { dashboardApi } from '@/api/endpoints/dashboard'
import { analyticsApi } from '@/api/endpoints/analytics'
import KpiStrip, { type KpiItem } from '@/components/layout/KpiStrip'
import { formatCurrency, cn } from '@/lib/utils'

const STAGE_BAR_COLORS: Record<string, string> = {
  new: '#6366f1',
  contacted: '#8b5cf6',
  qualified: '#eab308',
  proposal: '#f59e0b',
  negotiation: '#f97316',
  won: '#22c55e',
  lost: '#ef4444',
}

const DEFAULT_BAR_COLOR = '#94a3b8'

export default function Dashboard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
  })

  const { data: hunterAnalytics } = useQuery({
    queryKey: ['analytics', 'hunters', 30],
    queryFn: () => analyticsApi.hunters({ period_days: 30 }),
  })

  const { data: territoryAnalytics } = useQuery({
    queryKey: ['analytics', 'territories'],
    queryFn: () => analyticsApi.territories(),
  })

  const { data: productAnalytics } = useQuery({
    queryKey: ['analytics', 'products'],
    queryFn: () => analyticsApi.products(),
  })

  const { data: discountAnalytics } = useQuery({
    queryKey: ['analytics', 'discounts'],
    queryFn: () => analyticsApi.discounts(),
  })

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <Loader2 size={32} className="animate-spin text-indigo-500" />
          <p className="text-sm font-medium">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-red-500">Failed to load dashboard data. Please try again.</p>
      </div>
    )
  }

  const kpis: KpiItem[] = [
    { label: 'Total Leads', value: data.total_leads, icon: <Target size={20} />, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Unassigned', value: data.unassigned_leads, icon: <Clock size={20} />, color: 'bg-amber-50 text-amber-600' },
    { label: 'Pipeline Value', value: formatCurrency(data.pipeline_value), icon: <IndianRupee size={20} />, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Pending Approvals', value: data.pending_approvals, icon: <ShieldCheck size={20} />, color: 'bg-purple-50 text-purple-600' },
    { label: 'SLA Breaches', value: data.sla_breaches, icon: <AlertTriangle size={20} />, color: 'bg-red-50 text-red-600' },
    { label: 'Revenue This Month', value: formatCurrency(data.revenue_this_month), icon: <TrendingUp size={20} />, color: 'bg-teal-50 text-teal-600' },
    { label: 'Active Hunters', value: data.active_hunters, icon: <Users size={20} />, color: 'bg-blue-50 text-blue-600' },
    { label: 'Stale Leads', value: data.stale_leads_count, icon: <Activity size={20} />, color: 'bg-orange-50 text-orange-600' },
  ]

  const stageData = Object.entries(data.leads_by_stage ?? {}).map(([stage, count]) => ({
    stage: stage.charAt(0).toUpperCase() + stage.slice(1),
    count,
    fill: STAGE_BAR_COLORS[stage] ?? DEFAULT_BAR_COLOR,
  }))

  const topHunters: any[] = (hunterAnalytics?.hunters ?? []).slice(0, 5)
  const topTerritories: any[] = (territoryAnalytics?.territories ?? []).sort((a: any, b: any) => b.revenue - a.revenue).slice(0, 5)
  const topProducts: any[] = (productAnalytics?.top_products ?? []).slice(0, 5)
  const avgDiscount: number = discountAnalytics?.avg_discount_pct ?? 0
  const discountedOrders: number = discountAnalytics?.discounted_orders ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Overview of your sales pipeline and team performance.</p>
      </div>

      <KpiStrip items={kpis} />

      {/* Quick Actions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Quick Actions</h3>
        <div className="flex flex-wrap gap-2">
          <Link to="/leads/pool" className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700">
            <Target size={15} /> Assign Leads
          </Link>
          <Link to="/approvals" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <ShieldCheck size={15} /> Approval Queue {data.pending_approvals > 0 && <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">{data.pending_approvals}</span>}
          </Link>
          <Link to="/alerts" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Bell size={15} /> Alerts {data.sla_breaches > 0 && <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">{data.sla_breaches}</span>}
          </Link>
          <Link to="/leads/pipeline" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <TrendingUp size={15} /> Pipeline
          </Link>
          <Link to="/hunters" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Users size={15} /> Hunters
          </Link>
          <Link to="/analytics/hunters" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Activity size={15} /> Performance
          </Link>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Leads by Stage */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">Leads by Stage</h3>
          {stageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stageData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="stage" tick={{ fontSize: 12 }} width={90} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                  {stageData.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">No stage data available</p>
          )}
        </div>

        {/* Top Hunter Performance */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Top Hunters (This Month)</h3>
            <Link to="/analytics/hunters" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></Link>
          </div>
          {topHunters.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No data available</p>
          ) : (
            <div className="space-y-3">
              {topHunters.map((h: any, i: number) => (
                <div key={h.hunter_id} className="flex items-center gap-3">
                  <span className="w-5 text-xs font-bold text-slate-400">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-900 truncate">{h.name}</p>
                      <span className="text-xs font-semibold text-emerald-700">{formatCurrency(h.revenue)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                      <span>{h.won} won</span>
                      <span>{h.conversion_rate}% conv.</span>
                      {h.stale_leads > 0 && <span className="text-amber-600">{h.stale_leads} stale</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Second Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Territory Sales Snapshot */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><MapPin size={14} className="text-indigo-500" /> Territory Sales</h3>
            <Link to="/analytics/territories" className="text-xs text-indigo-600 hover:underline">View all</Link>
          </div>
          {topTerritories.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No territory data</p>
          ) : (
            <div className="space-y-2">
              {topTerritories.map((t: any) => (
                <div key={t.territory_id} className="flex items-center justify-between text-sm">
                  <span className="truncate text-slate-700 max-w-[60%]">{t.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{t.total_leads} leads</span>
                    <span className="font-semibold text-slate-900">{formatCurrency(t.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Movement */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><Package size={14} className="text-emerald-500" /> Top Products</h3>
            <Link to="/analytics/products" className="text-xs text-indigo-600 hover:underline">View all</Link>
          </div>
          {topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No product data</p>
          ) : (
            <div className="space-y-2">
              {topProducts.map((p: any) => (
                <div key={p.product_id} className="flex items-center justify-between text-sm">
                  <span className="truncate text-slate-700 max-w-[55%]">{p.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{p.units_sold ?? p.total_qty} units</span>
                    <span className="font-semibold text-slate-900">{formatCurrency(p.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Discount Exceptions */}
        <div className={cn(
          "rounded-xl border p-5 shadow-sm",
          avgDiscount > 12 ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-white"
        )}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Percent size={14} className={avgDiscount > 12 ? "text-red-500" : "text-amber-500"} /> Discount Overview
            </h3>
            <Link to="/pricing/discounts" className="text-xs text-indigo-600 hover:underline">Rules</Link>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Avg Discount</span>
              <span className={cn("font-bold", avgDiscount > 12 ? "text-red-600" : "text-slate-900")}>{avgDiscount.toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Discounted Orders</span>
              <span className="font-semibold text-slate-900">{discountedOrders}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Total Discount Given</span>
              <span className="font-semibold text-slate-900">{formatCurrency(discountAnalytics?.total_discount_given ?? 0)}</span>
            </div>
            {avgDiscount > 12 && (
              <div className="mt-2 rounded-md bg-red-100 px-3 py-2 text-xs text-red-700 font-medium">
                ⚠ Average discount exceeds 12% — review discount policies
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Attention Required Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Stale Leads + SLA */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/30 p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-amber-800 flex items-center gap-2"><AlertTriangle size={14} /> Attention Required</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/alerts" className="rounded-lg bg-white border border-amber-200 p-3 hover:shadow-sm transition-shadow">
              <p className="text-2xl font-bold text-amber-700">{data.sla_breaches}</p>
              <p className="text-xs text-amber-600 mt-1">SLA Breaches</p>
            </Link>
            <Link to="/alerts" className="rounded-lg bg-white border border-amber-200 p-3 hover:shadow-sm transition-shadow">
              <p className="text-2xl font-bold text-orange-600">{data.stale_leads_count}</p>
              <p className="text-xs text-orange-600 mt-1">Stale Leads</p>
            </Link>
            <Link to="/leads/pool" className="rounded-lg bg-white border border-amber-200 p-3 hover:shadow-sm transition-shadow">
              <p className="text-2xl font-bold text-slate-700">{data.unassigned_leads}</p>
              <p className="text-xs text-slate-500 mt-1">Unassigned Leads</p>
            </Link>
            <Link to="/approvals" className="rounded-lg bg-white border border-purple-200 p-3 hover:shadow-sm transition-shadow">
              <p className="text-2xl font-bold text-purple-700">{data.pending_approvals}</p>
              <p className="text-xs text-purple-600 mt-1">Pending Approvals</p>
            </Link>
          </div>
        </div>

        {/* Won This Month */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-emerald-800 flex items-center gap-2"><Trophy size={14} /> This Month</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-white border border-emerald-200 p-3">
              <p className="text-2xl font-bold text-emerald-700">{data.leads_won_this_month}</p>
              <p className="text-xs text-emerald-600 mt-1">Leads Won</p>
            </div>
            <div className="rounded-lg bg-white border border-emerald-200 p-3">
              <p className="text-xl font-bold text-slate-900">{formatCurrency(data.revenue_this_month)}</p>
              <p className="text-xs text-slate-500 mt-1">Revenue</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3">
              <p className="text-2xl font-bold text-slate-700">{data.active_hunters}</p>
              <p className="text-xs text-slate-500 mt-1">Active Hunters</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3">
              <p className="text-xl font-bold text-slate-900">{formatCurrency(data.pipeline_value)}</p>
              <p className="text-xs text-slate-500 mt-1">Pipeline Value</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
