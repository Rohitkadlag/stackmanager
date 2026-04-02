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
} from 'lucide-react'
import { dashboardApi } from '@/api/endpoints/dashboard'
import KpiStrip, { type KpiItem } from '@/components/layout/KpiStrip'
import { formatCurrency } from '@/lib/utils'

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
        <p className="text-sm text-red-500">
          Failed to load dashboard data. Please try again.
        </p>
      </div>
    )
  }

  // KPI items
  const kpis: KpiItem[] = [
    {
      label: 'Total Leads',
      value: data.total_leads,
      icon: <Target size={20} />,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Unassigned Leads',
      value: data.unassigned_leads,
      icon: <Clock size={20} />,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Pipeline Value',
      value: formatCurrency(data.pipeline_value),
      icon: <IndianRupee size={20} />,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending Approvals',
      value: data.pending_approvals,
      icon: <ShieldCheck size={20} />,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'SLA Breaches',
      value: data.sla_breaches,
      icon: <AlertTriangle size={20} />,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'Revenue This Month',
      value: formatCurrency(data.revenue_this_month),
      icon: <TrendingUp size={20} />,
      color: 'bg-teal-50 text-teal-600',
    },
  ]

  // Chart data
  const stageData = Object.entries(data.leads_by_stage).map(
    ([stage, count]) => ({
      stage: stage.charAt(0).toUpperCase() + stage.slice(1),
      count,
      fill: STAGE_BAR_COLORS[stage] ?? DEFAULT_BAR_COLOR,
    }),
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Overview of your sales pipeline and team performance.
        </p>
      </div>

      {/* KPI Strip */}
      <KpiStrip items={kpis} />

      {/* Cards Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Leads by Stage */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            Leads by Stage
          </h3>
          {stageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={stageData}
                layout="vertical"
                margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
              >
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="stage"
                  tick={{ fontSize: 12 }}
                  width={90}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                  {stageData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              No stage data available
            </p>
          )}
        </div>

        {/* Right column cards */}
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Active Hunters */}
          <Link
            to="/hunters"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Users size={20} />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {data.active_hunters}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Active Hunters
              </p>
              <ArrowRight
                size={16}
                className="text-slate-400 transition-transform group-hover:translate-x-1"
              />
            </div>
          </Link>

          {/* Leads Won This Month */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Trophy size={20} />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {data.leads_won_this_month}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <p className="text-sm font-medium text-slate-500">
                Leads Won This Month
              </p>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                <TrendingUp size={12} />
                Won
              </span>
            </div>
          </div>

          {/* Stale Leads */}
          <div className="flex flex-col justify-between rounded-xl border border-amber-200 bg-amber-50/40 p-6 shadow-sm sm:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {data.stale_leads_count}
                </p>
                <p className="text-sm font-medium text-amber-700">
                  Stale Leads &mdash; require attention
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/leads/pool"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Target size={16} />
            View Lead Pool
          </Link>
          <Link
            to="/approvals"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <ShieldCheck size={16} />
            Approval Queue
          </Link>
          <Link
            to="/alerts"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Bell size={16} />
            View Alerts
          </Link>
        </div>
      </div>
    </div>
  )
}
