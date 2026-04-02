import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, DollarSign, Pencil, PowerOff } from 'lucide-react'
import { pricingApi } from '@/api/endpoints/pricing'
import type { PriceList } from '@/types'
import DataTable from '@/components/shared/DataTable'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDate } from '@/lib/utils'

const EMPTY_FORM = { name: '', currency: 'INR', effective_from: '', effective_to: '', is_default: false }

export default function PricingRules() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Record<string, any>>(EMPTY_FORM)

  const { data, isLoading } = useQuery({
    queryKey: ['price-lists'],
    queryFn: pricingApi.listPriceLists,
  })

  const create = useMutation({
    mutationFn: pricingApi.createPriceList,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['price-lists'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => pricingApi.updatePriceList(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['price-lists'] }); setShowForm(false); setEditId(null) },
  })

  const deactivate = useMutation({
    mutationFn: (id: string) => pricingApi.deactivatePriceList(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['price-lists'] }),
  })

  const openEdit = (pl: PriceList) => {
    setEditId(pl.id)
    setForm({ name: pl.name, currency: pl.currency, effective_from: pl.effective_from ?? '', effective_to: pl.effective_to ?? '', is_default: pl.is_default })
    setShowForm(true)
  }

  const priceLists: PriceList[] = data ?? []

  const columns: ColumnDef<PriceList, any>[] = [
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-medium text-gray-900">{getValue() as string}</span> },
    { accessorKey: 'currency', header: 'Currency' },
    { accessorKey: 'effective_from', header: 'Effective From', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'effective_to', header: 'Effective To', cell: ({ getValue }) => formatDate(getValue() as string) },
    {
      accessorKey: 'is_default', header: 'Default',
      cell: ({ getValue }) => getValue()
        ? <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">Default</span>
        : <span className="text-gray-400">—</span>,
    },
    {
      accessorKey: 'is_active', header: 'Status',
      cell: ({ getValue }) => (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getValue() ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
          {getValue() ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    { accessorKey: 'created_at', header: 'Created', cell: ({ getValue }) => formatDate(getValue() as string) },
    {
      id: 'actions', header: '',
      cell: ({ row }) => {
        const pl = row.original
        return (
          <div className="flex items-center gap-1">
            <button onClick={() => openEdit(pl)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {pl.is_active && (
              <button onClick={() => deactivate.mutate(pl.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600">
                <PowerOff className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Price Lists</h1>
          <p className="mt-1 text-sm text-gray-500">Manage pricing tiers and effective dates</p>
        </div>
        <button onClick={() => { setEditId(null); setForm(EMPTY_FORM); setShowForm(true) }} className="btn-primary inline-flex items-center gap-1.5 text-sm">
          <Plus className="h-4 w-4" /> Create Price List
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Loading price lists..." />
      ) : !priceLists.length ? (
        <EmptyState
          icon={<DollarSign className="h-7 w-7" />}
          title="No price lists"
          description="Create your first price list to get started."
          action={{ label: 'Create Price List', onClick: () => { setEditId(null); setForm(EMPTY_FORM); setShowForm(true) } }}
        />
      ) : (
        <DataTable columns={columns} data={priceLists} />
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowForm(false); setEditId(null) }} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">{editId ? 'Edit Price List' : 'Create Price List'}</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input w-full" placeholder="e.g. Retail Q2 2026" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="input w-full" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective From</label>
                  <input type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} className="input w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective To</label>
                  <input type="date" value={form.effective_to} onChange={(e) => setForm({ ...form, effective_to: e.target.value })} className="input w-full" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="rounded border-gray-300" />
                <span className="text-gray-700">Set as default</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setShowForm(false); setEditId(null) }} className="btn-ghost">Cancel</button>
              <button
                onClick={() => editId ? update.mutate({ id: editId, data: form }) : create.mutate(form)}
                disabled={!form.name || create.isPending || update.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {create.isPending || update.isPending ? 'Saving...' : editId ? 'Save Changes' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
