import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { Users, Search, UserCheck, UserX, BarChart2, ArrowRight } from 'lucide-react'
import { huntersApi } from '@/api/endpoints/hunters'
import type { Hunter } from '@/types'
import DataTable from '@/components/shared/DataTable'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { cn } from '@/lib/utils'

const columns: ColumnDef<Hunter, any>[] = [
  {
    accessorKey: 'full_name',
    header: 'Hunter',
    cell: ({ row }) => {
      const h = row.original
      return (
        <Link to={`/hunters/${h.id}`} className="group flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
            {(h.full_name || h.email || 'H')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-indigo-600 group-hover:text-indigo-800">{h.full_name || h.email || 'N/A'}</p>
            <p className="text-xs text-gray-400">{h.employee_code || h.email}</p>
          </div>
        </Link>
      )
    },
  },
  {
    accessorKey: 'active_leads_count',
    header: 'Capacity',
    cell: ({ row }) => {
      const h = row.original
      const pct = h.max_active_leads ? (h.active_leads_count / h.max_active_leads) * 100 : 0
      return (
        <div className="min-w-[120px]">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-gray-500">{h.active_leads_count}/{h.max_active_leads}</span>
            <span className={cn('font-medium', pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-amber-600' : 'text-emerald-600')}>{Math.round(pct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-gray-200">
            <div className={cn('h-1.5 rounded-full', pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500')} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: 'specializations',
    header: 'Specializations',
    cell: ({ getValue }) => {
      const specs = getValue() as string[]
      if (!specs?.length) return <span className="text-gray-400 text-xs">—</span>
      return (
        <div className="flex flex-wrap gap-1">
          {specs.slice(0, 2).map((s) => (
            <span key={s} className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">{s}</span>
          ))}
          {specs.length > 2 && <span className="text-xs text-gray-500">+{specs.length - 2}</span>}
        </div>
      )
    },
    enableSorting: false,
  },
  {
    accessorKey: 'is_available',
    header: 'Status',
    cell: ({ row }) => {
      const h = row.original
      const atCap = h.active_leads_count >= h.max_active_leads
      if (!h.is_available || atCap) {
        return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700"><span className="h-1.5 w-1.5 rounded-full bg-red-500" />{atCap ? 'At Capacity' : 'Unavailable'}</span>
      }
      return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Available</span>
    },
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Link to={`/hunters/${row.original.id}`} className="text-xs text-gray-500 hover:text-indigo-600"><ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
    ),
    enableSorting: false,
  },
]

export default function HunterList() {
  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['hunters', search, availabilityFilter, page],
    queryFn: () => huntersApi.list({
      search,
      page,
      page_size: 20,
      ...(availabilityFilter === 'available' && { is_available: true }),
      ...(availabilityFilter === 'at_capacity' && { at_capacity: true }),
    }),
  })

  const hunters = data?.items ?? []
  const available = hunters.filter((h) => h.is_available && h.active_leads_count < h.max_active_leads).length
  const atCapacity = hunters.filter((h) => h.active_leads_count >= h.max_active_leads).length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales Hunters</h1>
          <p className="mt-1 text-sm text-gray-500">Manage and monitor your sales team</p>
        </div>
        <Link to="/analytics/hunters" className="btn-ghost inline-flex items-center gap-1.5 text-sm">
          <BarChart2 className="h-4 w-4" /> Analytics
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <button onClick={() => setAvailabilityFilter('')} className={cn('card flex items-center gap-3 p-4 text-left transition-shadow hover:shadow-md', !availabilityFilter && 'ring-2 ring-indigo-400')}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100"><Users className="h-4 w-4 text-indigo-600" /></div>
          <div><p className="text-xs text-gray-500">Total</p><p className="text-xl font-bold text-gray-900">{data?.total ?? 0}</p></div>
        </button>
        <button onClick={() => setAvailabilityFilter('available')} className={cn('card flex items-center gap-3 p-4 text-left transition-shadow hover:shadow-md', availabilityFilter === 'available' && 'ring-2 ring-emerald-400')}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100"><UserCheck className="h-4 w-4 text-emerald-600" /></div>
          <div><p className="text-xs text-gray-500">Available</p><p className="text-xl font-bold text-emerald-700">{available}</p></div>
        </button>
        <button onClick={() => setAvailabilityFilter('at_capacity')} className={cn('card flex items-center gap-3 p-4 text-left transition-shadow hover:shadow-md', availabilityFilter === 'at_capacity' && 'ring-2 ring-red-400')}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100"><UserX className="h-4 w-4 text-red-600" /></div>
          <div><p className="text-xs text-gray-500">At Capacity</p><p className="text-xl font-bold text-red-700">{atCapacity}</p></div>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Search by name, code, specialization..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-9 w-full" />
      </div>

      {isLoading ? (
        <LoadingState message="Loading hunters..." />
      ) : !hunters.length ? (
        <EmptyState icon={<Users className="h-7 w-7" />} title="No hunters found" description="Try adjusting your search filters." />
      ) : (
        <DataTable columns={columns} data={hunters} pagination={{ page, pageSize: 20, total: data?.total ?? 0, onPageChange: setPage }} />
      )}
    </div>
  )
}
