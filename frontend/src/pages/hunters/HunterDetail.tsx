import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft, Target, TrendingUp, Clock, DollarSign, Briefcase,
} from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import type { Lead } from '@/types'
import { huntersApi } from '@/api/endpoints/hunters'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

export default function HunterDetail() {
  const { id } = useParams<{ id: string }>()

  const { data: hunter, isLoading } = useQuery({
    queryKey: ['hunter', id],
    queryFn: () => huntersApi.get(id!),
    enabled: !!id,
  })

  const { data: performance } = useQuery({
    queryKey: ['hunter-performance', id],
    queryFn: () => huntersApi.getPerformance(id!),
    enabled: !!id,
  })

  const { data: leads } = useQuery({
    queryKey: ['hunter-leads', id],
    queryFn: () => huntersApi.getLeads(id!),
    enabled: !!id,
  })

  if (isLoading) return <LoadingState message="Loading hunter..." />
  if (!hunter) return <div className="py-16 text-center text-gray-500">Hunter not found</div>

  const perf = performance ?? {}
  const snapshots = perf.snapshots ?? []
  const hunterLeads: Lead[] = leads?.items ?? leads ?? []

  const kpis = [
    { label: 'Active Leads', value: hunter.active_leads_count, icon: Target, color: 'bg-blue-100 text-blue-600' },
    { label: 'Leads Won', value: perf.total_won ?? 0, icon: TrendingUp, color: 'bg-emerald-100 text-emerald-600' },
    { label: 'Conversion Rate', value: `${(perf.conversion_rate ?? 0).toFixed(1)}%`, icon: Target, color: 'bg-amber-100 text-amber-600' },
    { label: 'Avg Response', value: perf.avg_response_hours ? `${perf.avg_response_hours.toFixed(1)}h` : 'N/A', icon: Clock, color: 'bg-purple-100 text-purple-600' },
    { label: 'Revenue', value: formatCurrency(perf.total_revenue ?? 0), icon: DollarSign, color: 'bg-indigo-100 text-indigo-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/hunters" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{hunter.full_name || hunter.email || 'Hunter'}</h1>
            {hunter.is_available ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                Available
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
                At Capacity
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {hunter.employee_code && `${hunter.employee_code} · `}
            Capacity: {hunter.active_leads_count}/{hunter.max_active_leads} leads
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', kpi.color)}>
                <kpi.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-gray-500">{kpi.label}</p>
                <p className="text-lg font-bold text-gray-900">{kpi.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Chart */}
        <div className="lg:col-span-2 card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Performance Over Time</h2>
          {snapshots.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={snapshots}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="period_label" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip />
                <Line type="monotone" dataKey="leads_won" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Leads Won" />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-400">No performance data available</p>
          )}
        </div>

        {/* Profile */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Profile</h2>
          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="text-sm font-medium text-gray-900">{hunter.email || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Max Active Leads</p>
              <p className="text-sm font-medium text-gray-900">{hunter.max_active_leads}</p>
            </div>
            {hunter.specializations?.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 mb-1.5">Specializations</p>
                <div className="flex flex-wrap gap-1.5">
                  {hunter.specializations.map((s: string) => (
                    <span key={s} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-500">Joined</p>
              <p className="text-sm font-medium text-gray-900">{formatDate(hunter.created_at)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Current Leads */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">
          Current Leads ({hunterLeads.length})
        </h2>
        {hunterLeads.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">No active leads</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Company</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Contact</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Stage</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Priority</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Value</th>
                </tr>
              </thead>
              <tbody>
                {hunterLeads.map((lead: Lead) => (
                  <tr key={lead.id} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5">
                      <Link to={`/leads/${lead.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                        {lead.company_name || '-'}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-gray-700">{lead.contact_name}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={lead.stage} /></td>
                    <td className="px-4 py-2.5"><StatusBadge status={lead.priority} /></td>
                    <td className="px-4 py-2.5 text-gray-700">{formatCurrency(lead.estimated_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
