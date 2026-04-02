import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search, Grid3X3, Package, Plus, Download,
  Power, PowerOff, MoreVertical,
} from 'lucide-react'
import { productsApi } from '@/api/endpoints/products'
import type { Product } from '@/types'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { cn } from '@/lib/utils'

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green',
  inactive: 'badge-gray',
  draft: 'badge-yellow',
  discontinued: 'badge-red',
}

export default function ProductCatalog() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})
  const [menuOpen, setMenuOpen] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['products', search, category, status, page],
    queryFn: () => productsApi.list({
      page, page_size: 24,
      ...(search && { search }),
      ...(category && { category_id: category }),
      ...(status && { status }),
    }),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: productsApi.listCategories,
  })

  const createMutation = useMutation({
    mutationFn: productsApi.create,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['products'] }); setShowCreate(false); setForm({}) },
  })

  const activateMutation = useMutation({
    mutationFn: (id: string) => productsApi.activate(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['products'] }); setMenuOpen(null) },
  })

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => productsApi.deactivate(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['products'] }); setMenuOpen(null) },
  })

  const handleExport = async () => {
    const blob = await productsApi.export({ ...(category && { category_id: category }), ...(status && { status }) })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'products.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const products: Product[] = data?.items ?? []

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Catalog</h1>
          <p className="mt-1 text-sm text-gray-500">{data?.total ?? 0} products</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExport} className="btn-ghost inline-flex items-center gap-1.5 text-sm">
            <Download className="h-4 w-4" /> Export
          </button>
          <button onClick={() => { setShowCreate(true); setForm({}) }} className="btn-primary inline-flex items-center gap-1.5 text-sm">
            <Plus className="h-4 w-4" /> New Product
          </button>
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
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="input text-sm">
          <option value="">All Categories</option>
          {(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="input text-sm">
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
        <EmptyState icon={<Package className="h-7 w-7" />} title="No products found" description="Try adjusting your filters." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((p) => (
              <div key={p.id} className="card group overflow-hidden hover:shadow-md transition-shadow relative">
                {/* Menu */}
                <div className="absolute top-2 right-2 z-10">
                  <button
                    onClick={(e) => { e.preventDefault(); setMenuOpen(menuOpen === p.id ? null : p.id) }}
                    className="rounded-lg bg-white/80 p-1 text-gray-500 hover:bg-white hover:text-gray-800 shadow-sm"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {menuOpen === p.id && (
                    <div className="absolute right-0 mt-1 w-40 rounded-lg border border-gray-200 bg-white shadow-lg z-20">
                      {p.status !== 'active' ? (
                        <button onClick={() => activateMutation.mutate(p.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs text-emerald-700 hover:bg-emerald-50">
                          <Power className="h-3.5 w-3.5" /> Activate
                        </button>
                      ) : (
                        <button onClick={() => deactivateMutation.mutate(p.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50">
                          <PowerOff className="h-3.5 w-3.5" /> Deactivate
                        </button>
                      )}
                      <Link to={`/catalog/${p.id}`}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50">
                        View Details
                      </Link>
                    </div>
                  )}
                </div>

                <Link to={`/catalog/${p.id}`} className="block">
                  <div className={cn('flex h-40 items-center justify-center', p.status === 'inactive' || p.status === 'discontinued' ? 'bg-gray-100' : 'bg-gradient-to-br from-gray-50 to-gray-100')}>
                    <Grid3X3 className={cn('h-10 w-10 transition-colors', p.status === 'active' ? 'text-indigo-200 group-hover:text-indigo-300' : 'text-gray-200')} />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">{p.product_name}</p>
                        {p.design_code && <p className="text-xs text-gray-500 mt-0.5">{p.design_code}</p>}
                      </div>
                      <StatusBadge status={p.status} colorMap={STATUS_COLORS} />
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                      {p.occasion && <span className="capitalize">{p.occasion}</span>}
                      {p.gender && <span>· {p.gender}</span>}
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {(data?.total ?? 0) > 24 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-ghost text-sm disabled:opacity-50">Previous</button>
              <span className="text-sm text-gray-600">Page {page} of {Math.ceil((data?.total ?? 0) / 24)}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil((data?.total ?? 0) / 24)} className="btn-ghost text-sm disabled:opacity-50">Next</button>
            </div>
          )}
        </>
      )}

      {/* Create Product Dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900">New Product</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                <input value={form.product_name ?? ''} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="input w-full" placeholder="e.g. Diamond Solitaire Ring" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Design Code</label>
                <input value={form.design_code ?? ''} onChange={(e) => setForm({ ...form, design_code: e.target.value })} className="input w-full" placeholder="e.g. RNG-001" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={form.category_id ?? ''} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input w-full">
                  <option value="">Select...</option>
                  {(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occasion</label>
                <select value={form.occasion ?? ''} onChange={(e) => setForm({ ...form, occasion: e.target.value })} className="input w-full">
                  <option value="">Any</option>
                  <option value="wedding">Wedding</option>
                  <option value="daily">Daily</option>
                  <option value="festive">Festive</option>
                  <option value="gifting">Gifting</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select value={form.gender ?? ''} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input w-full">
                  <option value="">Any</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="unisex">Unisex</option>
                  <option value="kids">Kids</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status ?? 'draft'} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input w-full">
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowCreate(false)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => createMutation.mutate(form)}
                disabled={!form.product_name || createMutation.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {createMutation.isPending ? 'Creating...' : 'Create Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close menu on outside click */}
      {menuOpen && <div className="fixed inset-0 z-[9]" onClick={() => setMenuOpen(null)} />}
    </div>
  )
}
