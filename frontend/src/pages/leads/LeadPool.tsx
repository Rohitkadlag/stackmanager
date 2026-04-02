import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { UserPlus, Users, Search } from 'lucide-react'
import { leadsApi } from '@/api/endpoints/leads'
import { huntersApi } from '@/api/endpoints/hunters'
import type { Lead, Hunter } from '@/types'
import DataTable from '@/components/shared/DataTable'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatCurrency, formatDate } from '@/lib/utils'

const columns: ColumnDef<Lead, any>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <input
        type="checkbox"
        checked={table.getIsAllRowsSelected()}
        onChange={table.getToggleAllRowsSelectedHandler()}
        className="rounded border-gray-300"
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
        className="rounded border-gray-300"
      />
    ),
    enableSorting: false,
  },
  {
    accessorKey: 'company_name',
    header: 'Company',
    cell: ({ row }) => (
      <Link to={`/leads/${row.original.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
        {row.original.company_name || 'N/A'}
      </Link>
    ),
  },
  { accessorKey: 'contact_name', header: 'Contact' },
  { accessorKey: 'source', header: 'Source', cell: ({ getValue }) => (
    <span className="capitalize">{(getValue() as string).replace(/_/g, ' ')}</span>
  )},
  {
    accessorKey: 'priority',
    header: 'Priority',
    cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
  },
  {
    accessorKey: 'estimated_value',
    header: 'Est. Value',
    cell: ({ getValue }) => formatCurrency(getValue() as number),
  },
  {
    accessorKey: 'location_city',
    header: 'Location',
    cell: ({ row }) =>
      [row.original.location_city, row.original.location_state].filter(Boolean).join(', ') || '-',
  },
  {
    accessorKey: 'created_at',
    header: 'Created',
    cell: ({ getValue }) => formatDate(getValue() as string),
  },
]

export default function LeadPool() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [showAssign, setShowAssign] = useState(false)
  const [selectedHunter, setSelectedHunter] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['leads', 'pool', page, search, priority],
    queryFn: () =>
      leadsApi.list({
        unassigned: true,
        page,
        page_size: 20,
        ...(search && { search }),
        ...(priority && { priority }),
      }),
  })

  const { data: huntersData } = useQuery({
    queryKey: ['hunters'],
    queryFn: () => huntersApi.list(),
    enabled: showAssign,
  })

  const bulkAssign = useMutation({
    mutationFn: (data: { lead_ids: string[]; hunter_id: string }) =>
      leadsApi.bulkAssign(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      setShowAssign(false)
      setSelectedLeads([])
      setSelectedHunter('')
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lead Pool</h1>
          <p className="mt-1 text-sm text-gray-500">
            Unassigned leads waiting for assignment ({data?.total ?? 0})
          </p>
        </div>
        {selectedLeads.length > 0 && (
          <button
            onClick={() => setShowAssign(true)}
            className="btn-primary inline-flex items-center gap-2"
          >
            <UserPlus className="h-4 w-4" />
            Assign {selectedLeads.length} Lead{selectedLeads.length > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search leads..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="input pl-9 w-full"
          />
        </div>
        <select
          value={priority}
          onChange={(e) => { setPriority(e.target.value); setPage(1) }}
          className="input"
        >
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState message="Loading leads..." />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="No unassigned leads"
          description="All leads have been assigned to hunters."
        />
      ) : (
        <DataTable
          columns={columns}
          data={data.items}
          pagination={{
            page,
            pageSize: 20,
            total: data.total,
            onPageChange: setPage,
          }}
        />
      )}

      {/* Assignment Dialog */}
      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAssign(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Assign Leads to Hunter</h3>
            <p className="mt-1 text-sm text-gray-500">
              {selectedLeads.length} lead{selectedLeads.length > 1 ? 's' : ''} selected
            </p>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Select Hunter</label>
              <select
                value={selectedHunter}
                onChange={(e) => setSelectedHunter(e.target.value)}
                className="input w-full"
              >
                <option value="">Choose a hunter...</option>
                {huntersData?.items?.map((h: Hunter) => (
                  <option key={h.id} value={h.id}>
                    {h.full_name || h.employee_code} ({h.active_leads_count}/{h.max_active_leads})
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAssign(false)} className="btn-ghost">Cancel</button>
              <button
                onClick={() =>
                  bulkAssign.mutate({ lead_ids: selectedLeads, hunter_id: selectedHunter })
                }
                disabled={!selectedHunter || bulkAssign.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {bulkAssign.isPending ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
