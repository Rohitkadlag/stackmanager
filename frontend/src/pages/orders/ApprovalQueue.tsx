import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2, XCircle, RotateCcw, Clock, FileCheck,
  AlertTriangle, ArrowUpRight, Search, Percent,
} from 'lucide-react'
import { approvalsApi } from '@/api/endpoints/approvals'
import type { Approval } from '@/types'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatCurrency, formatDate, timeAgo, cn } from '@/lib/utils'

const TABS = ['pending', 'approved', 'rejected', 'rework', 'escalated', 'all'] as const

const ACTION_COLORS: Record<string, string> = {
  approve: 'bg-emerald-600 hover:bg-emerald-700',
  reject: 'bg-red-600 hover:bg-red-700',
  rework: 'bg-amber-600 hover:bg-amber-700',
  escalate: 'bg-blue-600 hover:bg-blue-700',
}

function agingDays(createdAt: string) {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24))
}

export default function ApprovalQueue() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<string>('pending')
  const [search, setSearch] = useState('')
  const [actionDialog, setActionDialog] = useState<{ id: string; action: string } | null>(null)
  const [actionNotes, setActionNotes] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['approvals', activeTab, search],
    queryFn: () => approvalsApi.list({
      ...(activeTab !== 'all' && { status: activeTab }),
      ...(search && { search }),
    }),
  })

  const { data: pendingData } = useQuery({
    queryKey: ['approvals', 'pending', ''],
    queryFn: () => approvalsApi.list({ status: 'pending' }),
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action, notes }: { id: string; action: string; notes: string }) =>
      approvalsApi.action(id, { action, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      setActionDialog(null)
      setActionNotes('')
    },
  })

  const approvals: Approval[] = data?.items ?? []
  const pendingCount = pendingData?.total ?? 0
  const overdueCount = (pendingData?.items ?? []).filter((a: Approval) => agingDays(a.created_at) >= 2).length
  const highDiscountCount = (pendingData?.items ?? []).filter((a: any) => (a.discount_pct ?? 0) > 20).length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
          <p className="mt-1 text-sm text-gray-500">Review and act on pending approval requests</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {overdueCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
              <AlertTriangle className="h-3 w-3" /> {overdueCount} overdue
            </span>
          )}
          {highDiscountCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
              <Percent className="h-3 w-3" /> {highDiscountCount} high-discount
            </span>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                activeTab === tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              )}
            >
              {tab}{tab === 'pending' && pendingCount > 0 && (
                <span className="ml-1.5 rounded-full bg-indigo-100 px-1.5 py-0.5 text-xs text-indigo-700">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-8 text-sm w-48"
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading approvals..." />
      ) : !approvals.length ? (
        <EmptyState
          icon={<FileCheck className="h-7 w-7" />}
          title="No approvals found"
          description={activeTab === 'pending' ? 'All caught up!' : `No ${activeTab} approvals.`}
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Order</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Type</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Amount</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Discount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Age</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((approval: any) => {
                const days = agingDays(approval.created_at)
                const isOverdue = days >= 2 && approval.status === 'pending'
                const isHighDiscount = (approval.discount_pct ?? 0) > 20
                return (
                  <tr key={approval.id} className={cn(
                    'border-b border-gray-100 hover:bg-gray-50/60',
                    isOverdue && 'bg-red-50/30',
                    isHighDiscount && !isOverdue && 'bg-orange-50/20'
                  )}>
                    <td className="px-4 py-3">
                      <Link to={`/orders/${approval.entity_id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                        {approval.order_number ?? approval.entity_id.slice(0, 8) + '…'}
                      </Link>
                      {isHighDiscount && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-xs text-orange-600 font-medium">
                          <Percent className="h-3 w-3" /> High Disc.
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600 capitalize">{approval.entity_type}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {approval.total_amount ? formatCurrency(approval.total_amount) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {approval.discount_pct != null ? (
                        <span className={cn('text-xs font-medium', approval.discount_pct > 20 ? 'text-red-600' : approval.discount_pct > 10 ? 'text-amber-600' : 'text-gray-600')}>
                          {approval.discount_pct.toFixed(1)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={approval.status} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-medium', isOverdue ? 'text-red-600' : days === 1 ? 'text-amber-600' : 'text-gray-500')}>
                        {days === 0 ? 'Today' : `${days}d`}
                        {isOverdue && ' ⚠'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {approval.status === 'pending' ? (
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => { setActionDialog({ id: approval.id, action: 'approve' }); setActionNotes('') }}
                            className="rounded bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => { setActionDialog({ id: approval.id, action: 'reject' }); setActionNotes('') }}
                            className="rounded bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => { setActionDialog({ id: approval.id, action: 'rework' }); setActionNotes('') }}
                            className="rounded bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100">
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => { setActionDialog({ id: approval.id, action: 'escalate' }); setActionNotes('') }}
                            className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">
                          {approval.decided_at ? formatDate(approval.decided_at) : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Action Dialog */}
      {actionDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setActionDialog(null)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 capitalize flex items-center gap-2">
              {actionDialog.action === 'approve' && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              {actionDialog.action === 'reject' && <XCircle className="h-5 w-5 text-red-600" />}
              {actionDialog.action === 'rework' && <RotateCcw className="h-5 w-5 text-amber-600" />}
              {actionDialog.action === 'escalate' && <ArrowUpRight className="h-5 w-5 text-blue-600" />}
              {actionDialog.action.charAt(0).toUpperCase() + actionDialog.action.slice(1)} Approval
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {actionDialog.action === 'escalate'
                ? 'This will escalate the request to senior management.'
                : `Add a note for this ${actionDialog.action} decision.`}
            </p>
            <textarea
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              rows={3}
              placeholder={actionDialog.action === 'rework' ? 'Describe what needs to be corrected...' : 'Notes (optional)...'}
              className="input w-full mt-4 text-sm resize-none"
            />
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setActionDialog(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => actionMutation.mutate({ id: actionDialog.id, action: actionDialog.action, notes: actionNotes })}
                disabled={actionMutation.isPending || (actionDialog.action === 'rework' && !actionNotes.trim())}
                className={cn('rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50', ACTION_COLORS[actionDialog.action] ?? 'bg-gray-600 hover:bg-gray-700')}
              >
                {actionMutation.isPending ? 'Processing...' : `Confirm ${actionDialog.action}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
