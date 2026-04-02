import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle, Clock, FileX, ExternalLink, CheckCircle2,
  ArrowUpRight, BellOff, Percent, TrendingDown, UserX,
} from 'lucide-react'
import api from '@/api/client'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDateTime, cn } from '@/lib/utils'

const TABS = [
  { key: 'sla_breaches', label: 'SLA Breaches', icon: Clock, color: 'text-red-600' },
  { key: 'stale_leads', label: 'Stale Leads', icon: AlertTriangle, color: 'text-amber-600' },
  { key: 'overdue_approvals', label: 'Overdue Approvals', icon: FileX, color: 'text-orange-600' },
  { key: 'high_discount', label: 'High Discount', icon: Percent, color: 'text-purple-600' },
  { key: 'underperformance', label: 'Underperformance', icon: TrendingDown, color: 'text-rose-600' },
] as const

type TabKey = (typeof TABS)[number]['key']

function ActionBtns({ onResolve, onEscalate, onSnooze }: { onResolve?: () => void; onEscalate?: () => void; onSnooze?: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      {onResolve && (
        <button onClick={onResolve} title="Resolve" className="rounded bg-emerald-50 px-1.5 py-1 text-emerald-700 hover:bg-emerald-100">
          <CheckCircle2 className="h-3.5 w-3.5" />
        </button>
      )}
      {onEscalate && (
        <button onClick={onEscalate} title="Escalate" className="rounded bg-blue-50 px-1.5 py-1 text-blue-700 hover:bg-blue-100">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      )}
      {onSnooze && (
        <button onClick={onSnooze} title="Snooze 24h" className="rounded bg-gray-100 px-1.5 py-1 text-gray-500 hover:bg-gray-200">
          <BellOff className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export default function AlertCenter() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabKey>('sla_breaches')
  const [resolved, setResolved] = useState<Set<string>>(new Set())
  const [snoozed, setSnoozed] = useState<Set<string>>(new Set())

  const { data, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const res = await api.get('/alerts/')
      return res.data
    },
  })

  const escalateMutation = useMutation({
    mutationFn: (alertId: string) => api.post(`/alerts/${alertId}/escalate`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alerts'] }),
  })

  const handleResolve = (key: string) => setResolved((s) => new Set([...s, key]))
  const handleSnooze = (key: string) => setSnoozed((s) => new Set([...s, key]))

  const alerts = data ?? {
    sla_breaches: [], stale_leads: [], overdue_approvals: [],
    high_discount: [], underperformance: [],
  }

  const counts = {
    sla_breaches: (alerts.sla_breaches?.filter((_: any, i: number) => !resolved.has(`sla_${i}`) && !snoozed.has(`sla_${i}`)) ?? []).length,
    stale_leads: (alerts.stale_leads?.filter((_: any, i: number) => !resolved.has(`stale_${i}`) && !snoozed.has(`stale_${i}`)) ?? []).length,
    overdue_approvals: (alerts.overdue_approvals?.filter((_: any, i: number) => !resolved.has(`app_${i}`) && !snoozed.has(`app_${i}`)) ?? []).length,
    high_discount: (alerts.high_discount?.filter((_: any, i: number) => !resolved.has(`disc_${i}`) && !snoozed.has(`disc_${i}`)) ?? []).length,
    underperformance: (alerts.underperformance?.filter((_: any, i: number) => !resolved.has(`perf_${i}`) && !snoozed.has(`perf_${i}`)) ?? []).length,
  }

  const totalAlerts = Object.values(counts).reduce((a, b) => a + b, 0)

  if (isLoading) return <LoadingState message="Loading alerts..." />

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alert Center</h1>
          <p className="mt-1 text-sm text-gray-500">
            {totalAlerts} active alert{totalAlerts !== 1 ? 's' : ''} requiring attention
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors inline-flex items-center gap-1.5',
              activeTab === tab.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            )}
          >
            <tab.icon className={cn('h-3.5 w-3.5', activeTab === tab.key ? tab.color : 'text-gray-400')} />
            {tab.label}
            {counts[tab.key] > 0 && (
              <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                {counts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* SLA Breaches */}
      {activeTab === 'sla_breaches' && (
        <div className="card overflow-hidden">
          {counts.sla_breaches === 0 ? (
            <EmptyState icon={<Clock className="h-7 w-7" />} title="No SLA breaches" description="All leads are within SLA." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">SLA Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Overdue</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.sla_breaches ?? []).map((a: any, i: number) => {
                  const key = `sla_${i}`
                  if (resolved.has(key) || snoozed.has(key)) return null
                  const hoursOverdue = a.hours_overdue ?? 0
                  const isCritical = hoursOverdue > 24
                  return (
                    <tr key={i} className={cn('border-b border-gray-100 hover:bg-gray-50/60', isCritical && 'bg-red-50/30')}>
                      <td className="px-4 py-3">
                        {a.lead_id ? (
                          <Link to={`/leads/${a.lead_id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                            {a.company_name ?? a.lead_id.slice(0, 8)}
                          </Link>
                        ) : <span className="font-medium text-gray-900">{a.company_name ?? '—'}</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{a.hunter_name ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-600 capitalize">{a.sla_type ?? 'assignment'}</td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', isCritical ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}>
                          {hoursOverdue.toFixed(0)}h overdue
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ActionBtns
                          onResolve={() => handleResolve(key)}
                          onEscalate={() => escalateMutation.mutate(a.lead_id ?? key)}
                          onSnooze={() => handleSnooze(key)}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Stale Leads */}
      {activeTab === 'stale_leads' && (
        <div className="card overflow-hidden">
          {counts.stale_leads === 0 ? (
            <EmptyState icon={<AlertTriangle className="h-7 w-7" />} title="No stale leads" description="All leads have recent activity." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Stage</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Stale For</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.stale_leads ?? []).map((a: any, i: number) => {
                  const key = `stale_${i}`
                  if (resolved.has(key) || snoozed.has(key)) return null
                  return (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        {a.lead_id ? (
                          <Link to={`/leads/${a.lead_id}`} className="font-medium text-indigo-600 hover:text-indigo-800">{a.company_name ?? a.lead_id.slice(0, 8)}</Link>
                        ) : <span className="font-medium text-gray-900">{a.company_name ?? '—'}</span>}
                      </td>
                      <td className="px-4 py-3 capitalize text-gray-600">{a.stage ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{a.hunter_name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', (a.days_stale ?? 0) > 14 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}>
                          {a.days_stale ?? 0}d
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ActionBtns onResolve={() => handleResolve(key)} onEscalate={() => escalateMutation.mutate(a.lead_id ?? key)} onSnooze={() => handleSnooze(key)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Overdue Approvals */}
      {activeTab === 'overdue_approvals' && (
        <div className="card overflow-hidden">
          {counts.overdue_approvals === 0 ? (
            <EmptyState icon={<FileX className="h-7 w-7" />} title="No overdue approvals" description="All approvals are up to date." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Entity</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Requested By</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Days Pending</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.overdue_approvals ?? []).map((a: any, i: number) => {
                  const key = `app_${i}`
                  if (resolved.has(key) || snoozed.has(key)) return null
                  return (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        <Link to="/approvals" className="font-medium text-indigo-600 hover:text-indigo-800">
                          {a.entity_type ?? 'Order'} {a.order_number ?? a.entity_id?.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{a.requested_by ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', (a.days_pending ?? 0) > 3 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}>
                          {a.days_pending ?? 0}d
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ActionBtns onResolve={() => handleResolve(key)} onEscalate={() => escalateMutation.mutate(a.entity_id ?? key)} onSnooze={() => handleSnooze(key)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* High Discount */}
      {activeTab === 'high_discount' && (
        <div className="card overflow-hidden">
          {counts.high_discount === 0 ? (
            <EmptyState icon={<Percent className="h-7 w-7" />} title="No high-discount alerts" description="All discounts are within policy." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Order</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Discount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.high_discount ?? []).map((a: any, i: number) => {
                  const key = `disc_${i}`
                  if (resolved.has(key) || snoozed.has(key)) return null
                  return (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60 bg-orange-50/20">
                      <td className="px-4 py-3">
                        <Link to={`/orders/${a.order_id}`} className="font-medium text-indigo-600 hover:text-indigo-800">{a.order_number ?? '—'}</Link>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{a.hunter_name ?? '—'}</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">{(a.discount_pct ?? 0).toFixed(1)}%</td>
                      <td className="px-4 py-3">
                        <ActionBtns onResolve={() => handleResolve(key)} onEscalate={() => escalateMutation.mutate(a.order_id ?? key)} onSnooze={() => handleSnooze(key)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Underperformance */}
      {activeTab === 'underperformance' && (
        <div className="card overflow-hidden">
          {counts.underperformance === 0 ? (
            <EmptyState icon={<UserX className="h-7 w-7" />} title="No underperformance alerts" description="All hunters are performing well." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Issue</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Metric</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.underperformance ?? []).map((a: any, i: number) => {
                  const key = `perf_${i}`
                  if (resolved.has(key) || snoozed.has(key)) return null
                  return (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        <Link to={`/hunters/${a.hunter_id}`} className="font-medium text-indigo-600 hover:text-indigo-800">{a.hunter_name ?? '—'}</Link>
                      </td>
                      <td className="px-4 py-3 text-gray-600 capitalize">{a.issue ?? 'low conversion'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">{a.metric ?? '—'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <ActionBtns onResolve={() => handleResolve(key)} onSnooze={() => handleSnooze(key)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
