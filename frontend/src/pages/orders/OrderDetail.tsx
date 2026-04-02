import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Package, User, CreditCard, FileText } from 'lucide-react'
import { ordersApi } from '@/api/endpoints/orders'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!id,
  })

  if (isLoading) return <LoadingState message="Loading order..." />
  if (!order) return <div className="py-16 text-center text-gray-500">Order not found</div>

  const lines = order.lines ?? []
  const customer = order.customer
  const payments = order.payments ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/approvals" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{order.order_number}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {order.order_type} · Placed {formatDate(order.order_date)}
          </p>
        </div>
      </div>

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
    </div>
  )
}
