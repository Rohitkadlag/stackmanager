import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Percent, Pencil, PowerOff } from 'lucide-react'
import { pricingApi } from '@/api/endpoints/pricing'
import type { DiscountRule } from '@/types'
import DataTable from '@/components/shared/DataTable'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDate } from '@/lib/utils'

const EMPTY_FORM = {
  name: '', rule_type: 'manual', scope_type: 'global', discount_type: 'percentage',
  discount_value: 0, max_discount_pct: '', requires_approval_above_pct: '',
  effective_from: '', effective_to: '', is_stackable: false,
}

export default function DiscountRules() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Record<string, any>>(EMPTY_FORM)

  const { data, isLoading } = useQuery({
    queryKey: ['discount-rules'],
    queryFn: () => pricingApi.listDiscountRules(false),
  })

  const create = useMutation({
    mutationFn: pricingApi.createDiscountRule,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['discount-rules'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => pricingApi.updateDiscountRule(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['discount-rules'] }); setShowForm(false); setEditId(null) },
  })

  const deactivate = useMutation({
    mutationFn: (id: string) => pricingApi.deactivateDiscountRule(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['discount-rules'] }),
  })

  const openEdit = (rule: DiscountRule) => {
    setEditId(rule.id)
    setForm({
      name: rule.name, rule_type: rule.rule_type, scope_type: rule.scope_type,
      discount_type: rule.discount_type, discount_value: rule.discount_value,
      max_discount_pct: rule.max_discount_pct ?? '', requires_approval_above_pct: rule.requires_approval_above_pct ?? '',
      effective_from: rule.effective_from ?? '', effective_to: rule.effective_to ?? '',
      is_stackable: rule.is_stackable ?? false,
    })
    setShowForm(true)
  }

  const rules: DiscountRule[] = data ?? []

  const columns: ColumnDef<DiscountRule, any>[] = [
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-medium text-gray-900">{getValue() as string}</span> },
    { accessorKey: 'rule_type', header: 'Type', cell: ({ getValue }) => <span className="capitalize text-sm">{(getValue() as string)?.replace(/_/g, ' ')}</span> },
    { accessorKey: 'scope_type', header: 'Scope', cell: ({ getValue }) => <span className="capitalize text-sm">{(getValue() as string)?.replace(/_/g, ' ') ?? '-'}</span> },
    {
      accessorKey: 'discount_type', header: 'Discount',
      cell: ({ row }) => { const r = row.original; return <span className="text-sm font-medium">{r.discount_value}{r.discount_type === 'percentage' ? '%' : ' flat'}</span> },
    },
    { accessorKey: 'max_discount_pct', header: 'Max %', cell: ({ getValue }) => getValue() != null ? `${getValue()}%` : '-' },
    { accessorKey: 'requires_approval_above_pct', header: 'Approval Above', cell: ({ getValue }) => getValue() != null ? `${getValue()}%` : '-' },
    { accessorKey: 'effective_from', header: 'From', cell: ({ getValue }) => formatDate(getValue() as string) },
    {
      accessorKey: 'is_active', header: 'Status',
      cell: ({ getValue }) => (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getValue() ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
          {getValue() ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      id: 'actions', header: '',
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex items-center gap-1">
            <button onClick={() => openEdit(r)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {r.is_active && (
              <button onClick={() => deactivate.mutate(r.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600">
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
          <h1 className="text-2xl font-bold text-gray-900">Discount Rules</h1>
          <p className="mt-1 text-sm text-gray-500">Configure discount policies and approval thresholds</p>
        </div>
        <button onClick={() => { setEditId(null); setForm(EMPTY_FORM); setShowForm(true) }} className="btn-primary inline-flex items-center gap-1.5 text-sm">
          <Plus className="h-4 w-4" /> Create Rule
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Loading rules..." />
      ) : !rules.length ? (
        <EmptyState
          icon={<Percent className="h-7 w-7" />}
          title="No discount rules"
          description="Create rules to manage discounting policies."
          action={{ label: 'Create Rule', onClick: () => { setEditId(null); setForm(EMPTY_FORM); setShowForm(true) } }}
        />
      ) : (
        <DataTable columns={columns} data={rules} />
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowForm(false); setEditId(null) }} />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900">{editId ? 'Edit Discount Rule' : 'Create Discount Rule'}</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input w-full" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rule Type</label>
                  <select value={form.rule_type} onChange={(e) => setForm({ ...form, rule_type: e.target.value })} className="input w-full">
                    <option value="manual">Manual</option>
                    <option value="automatic">Automatic</option>
                    <option value="coupon">Coupon</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scope</label>
                  <select value={form.scope_type} onChange={(e) => setForm({ ...form, scope_type: e.target.value })} className="input w-full">
                    <option value="global">Global</option>
                    <option value="category">Category</option>
                    <option value="product">Product</option>
                    <option value="customer">Customer</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                  <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="input w-full">
                    <option value="percentage">Percentage</option>
                    <option value="flat">Flat Amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                  <input type="number" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: +e.target.value })} className="input w-full" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount %</label>
                  <input type="number" value={form.max_discount_pct} onChange={(e) => setForm({ ...form, max_discount_pct: e.target.value ? +e.target.value : '' })} className="input w-full" placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Approval Above %</label>
                  <input type="number" value={form.requires_approval_above_pct} onChange={(e) => setForm({ ...form, requires_approval_above_pct: e.target.value ? +e.target.value : '' })} className="input w-full" placeholder="Optional" />
                </div>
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
                <input type="checkbox" checked={form.is_stackable} onChange={(e) => setForm({ ...form, is_stackable: e.target.checked })} className="rounded border-gray-300" />
                <span className="text-gray-700">Stackable with other discounts</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setShowForm(false); setEditId(null) }} className="btn-ghost">Cancel</button>
              <button
                onClick={() => editId ? update.mutate({ id: editId, data: form }) : create.mutate(form)}
                disabled={!form.name || create.isPending || update.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {create.isPending || update.isPending ? 'Saving...' : editId ? 'Save Changes' : 'Create Rule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
