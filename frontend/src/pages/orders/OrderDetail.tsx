import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Package, User, CreditCard, FileText,
  CheckCircle2, XCircle, RotateCcw, ArrowUpRight, Clock, Percent,
} from 'lucide-react'
import { ordersApi } from '@/api/endpoints/orders'
import { approvalsApi } from '@/api/endpoints/approvals'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, timeAgo, cn } from '@/lib/utils'

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [approvalNotes, setApprovalNotes] = useState('')
  const [showApprovalDialog, setShowApprovalDialog] = useState<string | null>(null)

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!id,
  })

  const { data: approvalsData } = useQuery({
    queryKey: ['order-approvals', id],
    queryFn: () => approvalsApi.list({ entity_id: id }),
    enabled: !!id,
  })

  const approvalMutation = useMutation({
    mutationFn: ({ approvalId, action, notes }: { approvalId: string; action: string; notes: string }) =>
      approvalsApi.action(approvalId, { action, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] })
      queryClient.invalidateQueries({ queryKey: ['order-approvals', id] })
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      setShowApprovalDialog(null)
      setApprovalNotes('')
    },
  })

  if (isLoading) return <LoadingState message="Loading order..." />
  if (!order) return <div className="py-16 text-center text-gray-500">Order not found</div>

  const lines = order.lines ?? []
  const customer = order.customer
  const payments = order.payments ?? []
  const orderApprovals: any[] = approvalsData?.items ?? []
  const pendingApproval = orderApprovals.find((a: any) => a.status === 'pending')
  const highDiscount = (order.discount_pct ?? 0) > 20

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/approvals" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{order.order_number}</h1>
            <StatusBadge status={order.status} />
            {highDiscount && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-700">
                <Percent className="h-3 w-3" /> High Discount ({(order.discount_pct ?? 0).toFixed(1)}%)
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {order.order_type} · Placed {formatDate(order.order_date)}
          </p>
        </div>
      </div>

      {/* Pending Approval Banner */}
      {pendingApproval && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              <span className="font-semibold">Approval pending</span> — requested {timeAgo(pendingApproval.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowApprovalDialog(`approve:${pendingApproval.id}`)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
            </button>
            <button onClick={() => setShowApprovalDialog(`reject:${pendingApproval.id}`)}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700">
              <XCircle className="h-3.5 w-3.5" /> Reject
            </button>
            <button onClick={() => setShowApprovalDialog(`rework:${pendingApproval.id}`)}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700">
              <RotateCcw className="h-3.5 w-3.5" /> Rework
            </button>
            <button onClick={() => setShowApprovalDialog(`escalate:${pendingApproval.id}`)}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
              <ArrowUpRight className="h-3.5 w-3.5" /> Escalate
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Lines */}
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
              <Package className="h-4 w-4" /> Order Lines ({lines.length})
            </h2>
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">No order lines</p>
            ) : (
              <div className="space-y-4">
                {lines.map((line: any, idx: number) => (
                  <div key={line.id ?? idx} className="rounded-lg border border-gray-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium text-gray-900">
                          {line.product_name ?? `Line ${idx + 1}`}
                        </p>
                        {line.variant_sku && (
                          <p className="text-xs text-gray-500">SKU: {line.variant_sku}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">
                          Qty: {line.quantity ?? 1}
                        </p>
                        {line.status && <StatusBadge status={line.status} />}
                      </div>
                    </div>

                    {/* Gold Details */}
                    {line.gold && (
                      <div className="mt-2 rounded-md bg-amber-50 p-3">
                        <p className="text-xs font-semibold uppercase text-amber-700 mb-2">Gold Details</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div><span className="text-amber-600">Karat:</span> <span className="font-medium text-gray-800">{line.gold.karat ?? '-'}</span></div>
                          <div><span className="text-amber-600">Weight:</span> <span className="font-medium text-gray-800">{line.gold.metal_weight_gm ?? '-'}g</span></div>
                          <div><span className="text-amber-600">Rate/gm:</span> <span className="font-medium text-gray-800">{formatCurrency(line.gold.rate_per_gm)}</span></div>
                          <div><span className="text-amber-600">Amount:</span> <span className="font-bold text-gray-800">{formatCurrency(line.gold.gold_amount)}</span></div>
                        </div>
                      </div>
                    )}

                    {/* Diamond Details */}
                    {line.diamond && (
                      <div className="mt-2 rounded-md bg-blue-50 p-3">
                        <p className="text-xs font-semibold uppercase text-blue-700 mb-2">Diamond Details</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div><span className="text-blue-600">Pieces:</span> <span className="font-medium text-gray-800">{line.diamond.pieces ?? '-'}</span></div>
                          <div><span className="text-blue-600">Carats:</span> <span className="font-medium text-gray-800">{line.diamond.total_carats ?? '-'}</span></div>
                          <div><span className="text-blue-600">Shape:</span> <span className="font-medium text-gray-800">{line.diamond.shape ?? '-'}</span></div>
                          <div><span className="text-blue-600">Amount:</span> <span className="font-bold text-gray-800">{formatCurrency(line.diamond.diamond_amount)}</span></div>
                        </div>
                      </div>
                    )}

                    {/* Line Pricing */}
                    {line.pricing && (
                      <div className="mt-2 rounded-md bg-gray-50 p-3">
                        <p className="text-xs font-semibold uppercase text-gray-600 mb-2">Pricing</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                          <div><span className="text-gray-500">Gold:</span> <span className="font-medium">{formatCurrency(line.pricing.gold_amount)}</span></div>
                          <div><span className="text-gray-500">Making:</span> <span className="font-medium">{formatCurrency(line.pricing.making_charges)}</span></div>
                          <div><span className="text-gray-500">Diamond:</span> <span className="font-medium">{formatCurrency(line.pricing.diamond_amount)}</span></div>
                          <div><span className="text-gray-500">Base:</span> <span className="font-medium">{formatCurrency(line.pricing.base_price)}</span></div>
                          <div><span className="text-gray-500">Margin:</span> <span className="font-medium">{line.pricing.margin_pct ?? 0}%</span></div>
                          <div><span className="text-gray-500">Selling:</span> <span className="font-bold text-gray-900">{formatCurrency(line.pricing.selling_price)}</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Order Summary */}
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
              <FileText className="h-4 w-4" /> Summary
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium text-gray-900">{formatCurrency(order.total_amount)}</span>
              </div>
              {(order.total_discount ?? 0) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Discount ({order.discount_pct ?? 0}%)</span>
                  <span className="font-medium text-red-600">-{formatCurrency(order.total_discount)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between">
                <span className="font-semibold text-gray-900">Total</span>
                <span className="text-lg font-bold text-gray-900">
                  {formatCurrency((order.total_amount ?? 0) - (order.total_discount ?? 0))}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          {customer && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
                <User className="h-4 w-4" /> Customer
              </h2>
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-900">{customer.company_name ?? customer.name}</p>
                {customer.customer_type && (
                  <p className="text-xs text-gray-500 capitalize">{customer.customer_type}</p>
                )}
                {customer.phone && <p className="text-xs text-gray-600">{customer.phone}</p>}
                {customer.email && <p className="text-xs text-gray-600">{customer.email}</p>}
                {customer.gst_number && (
                  <p className="text-xs text-gray-500">GST: {customer.gst_number}</p>
                )}
              </div>
            </div>
          )}

          {/* Payment Info */}
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
              <CreditCard className="h-4 w-4" /> Payment
            </h2>
            {payments.length > 0 ? (
              <div className="space-y-3">
                {payments.map((p: any, i: number) => (
                  <div key={i} className="flex justify-between text-sm">
                    <div>
                      <p className="text-gray-700 capitalize">{p.payment_method ?? 'Payment'}</p>
                      <p className="text-xs text-gray-500">{formatDate(p.payment_date)}</p>
                    </div>
                    <span className="font-medium text-gray-900">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No payments recorded</p>
            )}
          </div>

          {/* Approval History */}
          {orderApprovals.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
                <Clock className="h-4 w-4" /> Approval Timeline
              </h2>
              <div className="relative space-y-4 pl-6 before:absolute before:left-2 before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-gray-200">
                {orderApprovals.map((a: any, i: number) => {
                  const colors: Record<string, string> = {
                    pending: 'bg-amber-400',
                    approved: 'bg-emerald-500',
                    rejected: 'bg-red-500',
                    rework: 'bg-orange-400',
                    escalated: 'bg-blue-500',
                  }
                  return (
                    <div key={i} className="relative">
                      <span className={cn('absolute -left-4 top-1.5 h-2.5 w-2.5 rounded-full', colors[a.status] ?? 'bg-gray-400')} />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium capitalize', colors[a.status] ? `bg-${a.status === 'approved' ? 'emerald' : a.status === 'rejected' ? 'red' : 'amber'}-100 text-${a.status === 'approved' ? 'emerald' : a.status === 'rejected' ? 'red' : 'amber'}-700` : 'bg-gray-100 text-gray-700')}>
                            {a.status}
                          </span>
                          <span className="text-xs text-gray-400">{timeAgo(a.created_at)}</span>
                        </div>
                        {a.decision_notes && (
                          <p className="mt-1 text-xs text-gray-600 italic">"{a.decision_notes}"</p>
                        )}
                        {a.rework_instructions && (
                          <p className="mt-1 text-xs text-amber-700">↩ {a.rework_instructions}</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="card p-5">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Created</span>
                <span className="text-gray-700">{formatDate(order.created_at)}</span>
              </div>
              {order.submitted_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Submitted</span>
                  <span className="text-gray-700">{formatDate(order.submitted_at)}</span>
                </div>
              )}
              {order.approved_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Approved</span>
                  <span className="text-emerald-700">{formatDate(order.approved_at)}</span>
                </div>
              )}
              {order.rejected_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Rejected</span>
                  <span className="text-red-700">{formatDate(order.rejected_at)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Approval Action Dialog */}
      {showApprovalDialog && (() => {
        const [action, approvalId] = showApprovalDialog.split(':')
        const actionColors: Record<string, string> = {
          approve: 'bg-emerald-600 hover:bg-emerald-700',
          reject: 'bg-red-600 hover:bg-red-700',
          rework: 'bg-amber-600 hover:bg-amber-700',
          escalate: 'bg-blue-600 hover:bg-blue-700',
        }
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowApprovalDialog(null)} />
            <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900 capitalize">{action} Approval</h3>
              <p className="mt-1 text-sm text-gray-500">
                {action === 'rework' ? 'Describe what needs to be corrected.' : 'Add a note for this decision.'}
              </p>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                rows={3}
                placeholder="Notes..."
                className="input w-full mt-4 text-sm resize-none"
              />
              <div className="mt-4 flex justify-end gap-3">
                <button onClick={() => setShowApprovalDialog(null)} className="btn-ghost">Cancel</button>
                <button
                  onClick={() => approvalMutation.mutate({ approvalId, action, notes: approvalNotes })}
                  disabled={approvalMutation.isPending}
                  className={cn('rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50', actionColors[action] ?? 'bg-gray-600 hover:bg-gray-700')}
                >
                  {approvalMutation.isPending ? 'Processing...' : `Confirm ${action}`}
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
