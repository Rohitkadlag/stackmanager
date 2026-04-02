import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { Users, Search, UserCheck, UserX } from 'lucide-react'
import { huntersApi } from '@/api/endpoints/hunters'
import type { Hunter } from '@/types'
import DataTable from '@/components/shared/DataTable'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'

const columns: ColumnDef<Hunter, any>[] = [
  {
    accessorKey: 'full_name',
    header: 'Name',
    cell: ({ row }) => (
      <Link to={`/hunters/${row.original.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
        {row.original.full_name || row.original.email || 'N/A'}
      </Link>
    ),
  },
  { accessorKey: 'employee_code', header: 'Emp Code' },
  {
    accessorKey: 'active_leads_count',
    header: 'Active Leads',
    cell: ({ row }) => {
      const h = row.original
      const pct = h.max_active_leads ? (h.active_leads_count / h.max_active_leads) * 100 : 0
      return (
        <div className="flex items-center gap-2">
          <div className="h-2 w-20 rounded-full bg-gray-200">
            <div
              className={`h-2 rounded-full transition-all ${
                pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          <span className="text-sm text-gray-700">
            {h.active_leads_count}/{h.max_active_leads}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: 'specializations',
    header: 'Specializations',
    cell: ({ getValue }) => {
      const specs = getValue() as string[]
      if (!specs?.length) return <span className="text-gray-400">-</span>
      return (
        <div className="flex flex-wrap gap-1">
          {specs.slice(0, 3).map((s) => (
            <span key={s} className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
              {s}
            </span>
          ))}
          {specs.length > 3 && (
            <span className="text-xs text-gray-500">+{specs.length - 3}</span>
          )}
        </div>
      )
    },
    enableSorting: false,
  },
  {
    accessorKey: 'is_available',
    header: 'Status',
    cell: ({ getValue }) =>
      getValue() ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
          <span className="h-2 w-2 rounded-full bg-red-500" /> At Capacity
        </span>
      ),
  },
]

export default function HunterList() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['hunters', search, page],
    queryFn: () => huntersApi.list({ search, page, page_size: 20 }),
  })

  const hunters = data?.items ?? []
  const available = hunters.filter((h) => h.is_available).length
  const atCapacity = hunters.filter((h) => !h.is_available).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sales Hunters</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your sales team</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
            <Users className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Hunters</p>
            <p className="text-xl font-bold text-gray-900">{data?.total ?? 0}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
            <UserCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Available</p>
            <p className="text-xl font-bold text-emerald-700">{available}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
            <UserX className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">At Capacity</p>
            <p className="text-xl font-bold text-red-700">{atCapacity}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search hunters..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-9 w-full"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading hunters..." />
      ) : !hunters.length ? (
        <EmptyState icon={<Users className="h-7 w-7" />} title="No hunters found" />
      ) : (
        <DataTable
          columns={columns}
          data={hunters}
          pagination={{ page, pageSize: 20, total: data?.total ?? 0, onPageChange: setPage }}
        />
      )}
    </div>
  )
}
