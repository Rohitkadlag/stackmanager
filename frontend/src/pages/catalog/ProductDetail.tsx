import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Gem, Tag } from 'lucide-react'
import { productsApi } from '@/api/endpoints/products'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate } from '@/lib/utils'

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green',
  inactive: 'badge-gray',
  draft: 'badge-yellow',
  discontinued: 'badge-red',
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsApi.get(id!),
    enabled: !!id,
  })

  if (isLoading) return <LoadingState message="Loading product..." />
  if (!product) return <div className="py-16 text-center text-gray-500">Product not found</div>

  const variants = product.variants ?? []
  const stoneDetails = product.stone_details ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/catalog" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{product.product_name}</h1>
            <StatusBadge status={product.status} colorMap={STATUS_COLORS} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {product.design_code && `${product.design_code} · `}
            {product.is_sellable ? 'Sellable' : 'Not sellable'}
          </p>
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
    </div>
  )
}
