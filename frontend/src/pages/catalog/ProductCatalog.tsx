import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, Grid3X3, Package } from 'lucide-react'
import { productsApi } from '@/api/endpoints/products'
import type { Product } from '@/types'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green',
  inactive: 'badge-gray',
  draft: 'badge-yellow',
  discontinued: 'badge-red',
}

export default function ProductCatalog() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['products', search, category, status, page],
    queryFn: () =>
      productsApi.list({
        page,
        page_size: 24,
        ...(search && { search }),
        ...(category && { category_id: category }),
        ...(status && { status }),
      }),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: productsApi.listCategories,
  })

  const products: Product[] = data?.items ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Catalog</h1>
          <p className="mt-1 text-sm text-gray-500">{data?.total ?? 0} products</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or design code..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="input pl-9 w-full"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1) }}
          className="input"
        >
          <option value="">All Categories</option>
          {(categories ?? []).map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="input"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
          <option value="discontinued">Discontinued</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState message="Loading products..." />
      ) : !products.length ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="No products found"
          description="Try adjusting your filters."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((p) => (
              <Link
                key={p.id}
                to={`/catalog/${p.id}`}
                className="card group overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Image placeholder */}
                <div className="flex h-40 items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                  <Grid3X3 className="h-10 w-10 text-gray-300 group-hover:text-indigo-300 transition-colors" />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">{p.product_name}</p>
                      {p.design_code && (
                        <p className="text-xs text-gray-500 mt-0.5">{p.design_code}</p>
                      )}
                    </div>
                    <StatusBadge status={p.status} colorMap={STATUS_COLORS} />
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                    {p.occasion && <span className="capitalize">{p.occasion}</span>}
                    {p.gender && <span>· {p.gender}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {(data?.total ?? 0) > 24 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-ghost text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {Math.ceil((data?.total ?? 0) / 24)}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= Math.ceil((data?.total ?? 0) / 24)}
                className="btn-ghost text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
