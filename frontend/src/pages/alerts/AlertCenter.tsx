import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Clock, FileX, ExternalLink } from 'lucide-react'
import api from '@/api/client'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDateTime, cn } from '@/lib/utils'

const TABS = [
  { key: 'sla_breaches', label: 'SLA Breaches', icon: Clock },
  { key: 'stale_leads', label: 'Stale Leads', icon: AlertTriangle },
  { key: 'overdue_approvals', label: 'Overdue Approvals', icon: FileX },
] as const

type TabKey = (typeof TABS)[number]['key']

export default function AlertCenter() {
  const [activeTab, setActiveTab] = useState<TabKey>('sla_breaches')

  const { data, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const res = await api.get('/alerts/')
      return res.data
    },
  })

  const alerts = data ?? { sla_breaches: [], stale_leads: [], overdue_approvals: [] }

  const counts = {
    sla_breaches: alerts.sla_breaches?.length ?? 0,
    stale_leads: alerts.stale_leads?.length ?? 0,
    overdue_approvals: alerts.overdue_approvals?.length ?? 0,
  }

  const totalAlerts = counts.sla_breaches + counts.stale_leads + counts.overdue_approvals

  if (isLoading) return <LoadingState message="Loading alerts..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Alert Center</h1>
        <p className="mt-1 text-sm text-gray-500">
          {totalAlerts} active alert{totalAlerts !== 1 ? 's' : ''} requiring attention
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'relative rounded-md px-4 py-2 text-sm font-medium transition-colors inline-flex items-center gap-2',
              activeTab === tab.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {counts[tab.key] > 0 && (
              <span className={cn(
                'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                activeTab === tab.key
                  ? 'bg-red-100 text-red-700'
                  : 'bg-gray-200 text-gray-600'
              )}>
                {counts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* SLA Breaches */}
      {activeTab === 'sla_breaches' && (
        <div className="card overflow-hidden">
          {alerts.sla_breaches?.length === 0 ? (
            <EmptyState icon={<Clock className="h-7 w-7" />} title="No SLA breaches" description="All leads are within SLA." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">SLA Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Deadline</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Severity</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {alerts.sla_breaches.map((a: any, i: number) => {
                  const hoursOverdue = a.hours_overdue ?? 0
                  const isCritical = hoursOverdue > 24
                  return (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                      <td className="px-4 py-3 font-medium text-gray-900">{a.company_name ?? a.lead_id?.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-gray-700">{a.hunter_name ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-700 capitalize">{a.sla_type ?? 'assignment'}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDateTime(a.deadline)}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                          isCritical ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        )}>
                          {isCritical ? 'Critical' : 'Warning'} ({hoursOverdue.toFixed(0)}h)
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {a.lead_id && (
                          <Link to={`/leads/${a.lead_id}`} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800">
                            View <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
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
          {alerts.stale_leads?.length === 0 ? (
            <EmptyState icon={<AlertTriangle className="h-7 w-7" />} title="No stale leads" description="All leads have recent activity." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Stage</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Days Stale</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {alerts.stale_leads.map((a: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-3 font-medium text-gray-900">{a.company_name ?? a.lead_id?.slice(0, 8)}</td>
                    <td className="px-4 py-3 capitalize text-gray-700">{a.stage ?? '-'}</td>
                    <td className="px-4 py-3 text-gray-700">{a.hunter_name ?? '-'}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                        (a.days_stale ?? 0) > 7 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      )}>
                        {a.days_stale ?? 0} days
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {a.lead_id && (
                        <Link to={`/leads/${a.lead_id}`} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800">
                          View <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Overdue Approvals */}
      {activeTab === 'overdue_approvals' && (
        <div className="card overflow-hidden">
          {alerts.overdue_approvals?.length === 0 ? (
            <EmptyState icon={<FileX className="h-7 w-7" />} title="No overdue approvals" description="All approvals are up to date." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Entity</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Requested By</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Days Pending</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {alerts.overdue_approvals.map((a: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {a.entity_type ?? 'Order'} {a.order_number ?? a.entity_id?.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{a.requested_by ?? '-'}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                        (a.days_pending ?? 0) > 3 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      )}>
                        {a.days_pending ?? 0} days
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link to="/approvals" className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800">
                        Review <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
