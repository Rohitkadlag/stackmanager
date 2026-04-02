import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Gem, Tag, Pencil, Power, PowerOff, History } from 'lucide-react'
import { productsApi } from '@/api/endpoints/products'
import { analyticsApi } from '@/api/endpoints/analytics'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, timeAgo, cn } from '@/lib/utils'

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green',
  inactive: 'badge-gray',
  draft: 'badge-yellow',
  discontinued: 'badge-red',
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState<Record<string, any>>({})

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsApi.get(id!),
    enabled: !!id,
  })

  const { data: auditData } = useQuery({
    queryKey: ['audit-logs', 'product', id],
    queryFn: () => analyticsApi.auditLogs({ entity_type: 'product', entity_id: id, page_size: 10 }),
    enabled: !!id,
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => productsApi.update(id!, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['product', id] }); setShowEdit(false) },
  })

  const activateMutation = useMutation({
    mutationFn: () => productsApi.activate(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['product', id] }),
  })

  const deactivateMutation = useMutation({
    mutationFn: () => productsApi.deactivate(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['product', id] }),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: productsApi.listCategories,
  })

  if (isLoading) return <LoadingState message="Loading product..." />
  if (!product) return <div className="py-16 text-center text-gray-500">Product not found</div>

  const variants = product.variants ?? []
  const stoneDetails = product.stone_details ?? []
  const auditLogs: any[] = auditData?.items ?? []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/catalog" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{product.product_name}</h1>
            <StatusBadge status={product.status} colorMap={STATUS_COLORS} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {product.design_code && `${product.design_code} · `}
            {product.is_sellable ? 'Sellable' : 'Not sellable'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setEditForm({ product_name: product.product_name, design_code: product.design_code, occasion: product.occasion, gender: product.gender, description: product.description, category_id: product.category_id }); setShowEdit(true) }}
            className="btn-ghost inline-flex items-center gap-1.5 text-sm"
          >
            <Pencil className="h-4 w-4" /> Edit
          </button>
          {product.status === 'active' ? (
            <button onClick={() => deactivateMutation.mutate()} disabled={deactivateMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
              <PowerOff className="h-4 w-4" /> Deactivate
            </button>
          ) : (
            <button onClick={() => activateMutation.mutate()} disabled={activateMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
              <Power className="h-4 w-4" /> Activate
            </button>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Product Info</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-500">Category</p>
            <p className="text-sm font-medium text-gray-900">{product.category_name ?? '-'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Occasion</p>
            <p className="text-sm font-medium text-gray-900 capitalize">{product.occasion ?? '-'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Gender</p>
            <p className="text-sm font-medium text-gray-900 capitalize">{product.gender ?? '-'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created</p>
            <p className="text-sm font-medium text-gray-900">{formatDate(product.created_at)}</p>
          </div>
        </div>
        {product.description && (
          <p className="mt-4 text-sm text-gray-600 border-t pt-4">{product.description}</p>
        )}
      </div>

      {/* Variants */}
      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
          <Tag className="h-4 w-4" /> Variants ({variants.length})
        </h2>
        {variants.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">No variants</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">SKU</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Karat</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Metal</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Gross Wt</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Gold Amt</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Diamond Q</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Carats</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Diamond Amt</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Making</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Base</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Selling</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v: any) => (
                  <tr key={v.id} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-3 py-2.5 font-medium text-gray-900">{v.variant_sku}</td>
                    <td className="px-3 py-2.5 text-gray-700">{v.karat ?? '-'}</td>
                    <td className="px-3 py-2.5 text-gray-700">{v.metal_type ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{v.gross_weight_gm}g</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(v.gold_amount)}</td>
                    <td className="px-3 py-2.5 text-gray-700">{v.diamond_quality ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{v.total_carats}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(v.diamond_amount)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(v.making_charges)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(v.base_price)}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-gray-900">{formatCurrency(v.selling_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stone Details */}
      {stoneDetails.length > 0 && (
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
            <Gem className="h-4 w-4" /> Stone Details ({stoneDetails.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Stone</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Shape</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Pieces</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Carats</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Clarity</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Color</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Setting</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Rate/Ct</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Amount</th>
                </tr>
              </thead>
              <tbody>
                {stoneDetails.map((s: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-3 py-2.5 font-medium text-gray-900">{s.stone_type}</td>
                    <td className="px-3 py-2.5 text-gray-700">{s.shape ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{s.pieces ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{s.total_carats ?? '-'}</td>
                    <td className="px-3 py-2.5 text-gray-700">{s.clarity ?? '-'}</td>
                    <td className="px-3 py-2.5 text-gray-700">{s.color ?? '-'}</td>
                    <td className="px-3 py-2.5 text-gray-700">{s.setting_type ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(s.rate_per_carat)}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-gray-900">{formatCurrency(s.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Panel */}
      {auditLogs.length > 0 && (
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
            <History className="h-4 w-4" /> Change History
          </h2>
          <div className="space-y-3">
            {auditLogs.map((log: any, i: number) => (
              <div key={i} className="flex items-start gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div className="mt-0.5 h-2 w-2 flex-shrink-0 rounded-full bg-indigo-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-gray-900 capitalize">{log.action?.replace('_', ' ')}</span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className="text-xs text-gray-500">{log.performed_by_name ?? log.performed_by ?? 'System'}</span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className="text-xs text-gray-400">{timeAgo(log.created_at)}</span>
                  </div>
                  {log.changes && (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {Object.entries(log.changes).map(([field, change]: [string, any]) => (
                        <span key={field} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                          {field}: <span className="text-red-500 line-through">{String(change.before ?? '—')}</span>
                          {' → '}
                          <span className="text-emerald-600">{String(change.after ?? '—')}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Product Dialog */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEdit(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900">Edit Product</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                <input value={editForm.product_name ?? ''} onChange={(e) => setEditForm({ ...editForm, product_name: e.target.value })} className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Design Code</label>
                <input value={editForm.design_code ?? ''} onChange={(e) => setEditForm({ ...editForm, design_code: e.target.value })} className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={editForm.category_id ?? ''} onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })} className="input w-full">
                  <option value="">Select...</option>
                  {(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occasion</label>
                <select value={editForm.occasion ?? ''} onChange={(e) => setEditForm({ ...editForm, occasion: e.target.value })} className="input w-full">
                  <option value="">Any</option>
                  <option value="wedding">Wedding</option>
                  <option value="daily">Daily</option>
                  <option value="festive">Festive</option>
                  <option value="gifting">Gifting</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select value={editForm.gender ?? ''} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} className="input w-full">
                  <option value="">Any</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="unisex">Unisex</option>
                  <option value="kids">Kids</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} className="input w-full resize-none" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowEdit(false)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => updateMutation.mutate(editForm)}
                disabled={!editForm.product_name || updateMutation.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
