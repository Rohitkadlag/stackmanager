import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Shield, ChevronDown, ChevronUp } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDateTime, cn } from '@/lib/utils'

const ACTION_COLORS: Record<string, string> = {
  create: 'bg-emerald-100 text-emerald-700',
  update: 'bg-blue-100 text-blue-700',
  delete: 'bg-red-100 text-red-700',
  assign: 'bg-indigo-100 text-indigo-700',
  reassign: 'bg-purple-100 text-purple-700',
  approve: 'bg-teal-100 text-teal-700',
  reject: 'bg-rose-100 text-rose-700',
  escalate: 'bg-orange-100 text-orange-700',
  activate: 'bg-green-100 text-green-700',
  deactivate: 'bg-gray-100 text-gray-700',
}

function DiffCell({ oldVal, newVal }: { oldVal?: any; newVal?: any }) {
  const [expanded, setExpanded] = useState(false)
  const hasData = oldVal || newVal
  if (!hasData) return <span className="text-gray-400 text-xs">—</span>

  const old = oldVal ? JSON.stringify(oldVal, null, 2) : null
  const nw = newVal ? JSON.stringify(newVal, null, 2) : null

  return (
    <div>
      <button onClick={() => setExpanded((v) => !v)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline">
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        {expanded ? 'Hide diff' : 'Show diff'}
      </button>
      {expanded && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {old && (
            <div className="rounded bg-red-50 p-2 text-xs font-mono text-red-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
              <p className="font-bold text-red-600 mb-1">Before</p>
              {old}
            </div>
          )}
          {nw && (
            <div className="rounded bg-emerald-50 p-2 text-xs font-mono text-emerald-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
              <p className="font-bold text-emerald-600 mb-1">After</p>
              {nw}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function AuditLogs() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [entityType, setEntityType] = useState('')
  const [action, setAction] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, search, entityType, action, dateFrom, dateTo],
    queryFn: () => analyticsApi.auditLogs({
      page,
      page_size: 25,
      ...(search && { search }),
      ...(entityType && { entity_type: entityType }),
      ...(action && { action }),
      ...(dateFrom && { date_from: dateFrom }),
      ...(dateTo && { date_to: dateTo }),
    }),
  })

  const logs: any[] = data?.items ?? []
  const total: number = data?.total ?? 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-gray-500">Immutable record of all system actions</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by entity ID or user..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="input pl-9 w-full text-sm"
          />
        </div>
        <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1) }} className="input text-sm">
          <option value="">All Entities</option>
          <option value="lead">Lead</option>
          <option value="order">Order</option>
          <option value="approval">Approval</option>
          <option value="hunter">Hunter</option>
          <option value="product">Product</option>
          <option value="territory">Territory</option>
          <option value="discount_rule">Discount Rule</option>
          <option value="price_list">Price List</option>
        </select>
        <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1) }} className="input text-sm">
          <option value="">All Actions</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
          <option value="assign">Assign</option>
          <option value="reassign">Reassign</option>
          <option value="approve">Approve</option>
          <option value="reject">Reject</option>
          <option value="escalate">Escalate</option>
          <option value="activate">Activate</option>
          <option value="deactivate">Deactivate</option>
        </select>
        <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} className="input text-sm" placeholder="From" />
        <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} className="input text-sm" placeholder="To" />
        {(search || entityType || action || dateFrom || dateTo) && (
          <button onClick={() => { setSearch(''); setEntityType(''); setAction(''); setDateFrom(''); setDateTo(''); setPage(1) }}
            className="text-xs text-indigo-600 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {/* Results count */}
      <p className="text-xs text-gray-500">{total.toLocaleString()} log entries</p>

      {isLoading ? (
        <LoadingState message="Loading audit logs..." />
      ) : !logs.length ? (
        <EmptyState icon={<Shield className="h-7 w-7" />} title="No audit logs found" description="Try adjusting your filters." />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Timestamp</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Entity</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Entity ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Changes</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: any) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50/60 align-top">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-3 text-xs text-gray-700 whitespace-nowrap">{log.user_name ?? log.user_id?.slice(0, 8) ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium capitalize', ACTION_COLORS[log.action] ?? 'bg-gray-100 text-gray-700')}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700 capitalize">{log.entity_type}</td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-500">{log.entity_id?.slice(0, 12)}…</td>
                  <td className="px-4 py-3 max-w-sm">
                    <DiffCell oldVal={log.old_values} newVal={log.new_values} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {total > 25 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
              <p className="text-xs text-gray-500">
                Page {page} of {Math.ceil(total / 25)}
              </p>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn-ghost text-sm disabled:opacity-40">Previous</button>
                <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / 25)}
                  className="btn-ghost text-sm disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
