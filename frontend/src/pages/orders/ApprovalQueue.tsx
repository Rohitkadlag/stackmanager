import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, XCircle, RotateCcw, Clock, FileCheck } from 'lucide-react'
import { approvalsApi } from '@/api/endpoints/approvals'
import type { Approval } from '@/types'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDate, timeAgo, cn } from '@/lib/utils'

const TABS = ['pending', 'approved', 'rejected', 'rework', 'all'] as const

const APPROVAL_COLORS: Record<string, string> = {
  pending: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',
  rework: 'badge-purple',
  escalated: 'badge-blue',
}

export default function ApprovalQueue() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<string>('pending')
  const [actionDialog, setActionDialog] = useState<{
    id: string
    action: string
  } | null>(null)
  const [actionNotes, setActionNotes] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['approvals', activeTab],
    queryFn: () =>
      approvalsApi.list(activeTab !== 'all' ? { status: activeTab } : {}),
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

  const actionButtons = (approval: Approval) => {
    if (approval.status !== 'pending') return null
    return (
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
        <button
          onClick={(e) => { e.preventDefault(); setActionDialog({ id: approval.id, action: 'approve' }) }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
        </button>
        <button
          onClick={(e) => { e.preventDefault(); setActionDialog({ id: approval.id, action: 'reject' }) }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
        >
          <XCircle className="h-3.5 w-3.5" /> Reject
        </button>
        <button
          onClick={(e) => { e.preventDefault(); setActionDialog({ id: approval.id, action: 'rework' }) }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Rework
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
        <p className="mt-1 text-sm text-gray-500">Review and approve pending requests</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'rounded-md px-4 py-1.5 text-sm font-medium capitalize transition-colors',
              activeTab === tab
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingState message="Loading approvals..." />
      ) : !approvals.length ? (
        <EmptyState
          icon={<FileCheck className="h-7 w-7" />}
          title="No approvals found"
          description={activeTab === 'pending' ? 'No pending approvals at this time.' : `No ${activeTab} approvals.`}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {approvals.map((approval) => {
            const CardWrapper = approval.entity_type === 'order'
              ? ({ children }: { children: React.ReactNode }) => (
                  <Link to={`/orders/${approval.entity_id}`} className="block">{children}</Link>
                )
              : ({ children }: { children: React.ReactNode }) => <div>{children}</div>

            return (
              <CardWrapper key={approval.id}>
                <div className="card p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
                        <Clock className="h-4 w-4 text-indigo-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 capitalize">
                          {approval.entity_type} Approval
                        </p>
                        <p className="text-xs text-gray-500">
                          ID: {approval.entity_id.slice(0, 8)}...
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={approval.status} colorMap={APPROVAL_COLORS} />
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Requested</span>
                      <span className="text-gray-700">{timeAgo(approval.created_at)}</span>
                    </div>
                    {approval.decided_at && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Decided</span>
                        <span className="text-gray-700">{formatDate(approval.decided_at)}</span>
                      </div>
                    )}
                    {approval.decision_notes && (
                      <p className="text-xs text-gray-600 mt-2 italic">"{approval.decision_notes}"</p>
                    )}
                  </div>

                  {actionButtons(approval)}
                </div>
              </CardWrapper>
            )
          })}
        </div>
      )}

      {/* Action Dialog */}
      {actionDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setActionDialog(null)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 capitalize">
              {actionDialog.action} Approval
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Add a comment for this {actionDialog.action} action.
            </p>
            <textarea
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              rows={3}
              placeholder="Notes (optional)..."
              className="input w-full mt-4 text-sm resize-none"
            />
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setActionDialog(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() =>
                  actionMutation.mutate({
                    id: actionDialog.id,
                    action: actionDialog.action,
                    notes: actionNotes,
                  })
                }
                disabled={actionMutation.isPending}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors',
                  actionDialog.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' :
                  actionDialog.action === 'reject' ? 'bg-red-600 hover:bg-red-700' :
                  'bg-amber-600 hover:bg-amber-700'
                )}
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
