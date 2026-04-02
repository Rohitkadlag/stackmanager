import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { LayoutGrid, List, Search } from 'lucide-react'
import { leadsApi } from '@/api/endpoints/leads'
import type { Lead } from '@/types'
import DataTable from '@/components/shared/DataTable'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, timeAgo, cn } from '@/lib/utils'

const STAGES = ['all', 'new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
const STAGE_BG: Record<string, string> = {
  new: 'bg-blue-50 border-blue-200',
  contacted: 'bg-purple-50 border-purple-200',
  qualified: 'bg-amber-50 border-amber-200',
  proposal: 'bg-yellow-50 border-yellow-200',
  negotiation: 'bg-orange-50 border-orange-200',
  won: 'bg-emerald-50 border-emerald-200',
  lost: 'bg-red-50 border-red-200',
}

const columns: ColumnDef<Lead, any>[] = [
  {
    accessorKey: 'company_name',
    header: 'Company',
    cell: ({ row }) => (
      <Link to={`/leads/${row.original.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
        {row.original.company_name || row.original.contact_name}
      </Link>
    ),
  },
  { accessorKey: 'contact_name', header: 'Contact' },
  {
    accessorKey: 'stage',
    header: 'Stage',
    cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
  },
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
    accessorKey: 'updated_at',
    header: 'Last Updated',
    cell: ({ getValue }) => timeAgo(getValue() as string),
  },
]

function KanbanCard({ lead }: { lead: Lead }) {
  return (
    <Link
      to={`/leads/${lead.id}`}
      className="block rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
    >
      <p className="font-medium text-sm text-gray-900 truncate">
        {lead.company_name || lead.contact_name}
      </p>
      <p className="text-xs text-gray-500 mt-0.5">{lead.contact_name}</p>
      <div className="mt-2 flex items-center justify-between">
        <StatusBadge status={lead.priority} />
        <span className="text-xs font-medium text-gray-600">
          {formatCurrency(lead.estimated_value)}
        </span>
      </div>
      <p className="text-xs text-gray-400 mt-1.5">{timeAgo(lead.updated_at)}</p>
    </Link>
  )
}

export default function LeadPipeline() {
  const [activeStage, setActiveStage] = useState('all')
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['leads', 'pipeline', activeStage, search, page],
    queryFn: () =>
      leadsApi.list({
        page,
        page_size: 50,
        ...(activeStage !== 'all' && { stage: activeStage }),
        ...(search && { search }),
      }),
  })

  const leadsByStage = (data?.items ?? []).reduce<Record<string, Lead[]>>((acc, lead) => {
    if (!acc[lead.stage]) acc[lead.stage] = []
    acc[lead.stage].push(lead)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
          <p className="mt-1 text-sm text-gray-500">Track leads through sales stages</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
          <button
            onClick={() => setView('list')}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              view === 'list' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView('kanban')}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              view === 'kanban' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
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
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((stage) => (
            <button
              key={stage}
              onClick={() => { setActiveStage(stage); setPage(1) }}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors',
                activeStage === stage
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading pipeline..." />
      ) : view === 'list' ? (
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          pagination={{
            page,
            pageSize: 50,
            total: data?.total ?? 0,
            onPageChange: setPage,
          }}
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.filter((s) => s !== 'all').map((stage) => (
            <div key={stage} className="flex-shrink-0 w-72">
              <div className={cn('rounded-t-lg border-t-2 px-3 py-2', STAGE_BG[stage] ?? 'bg-gray-50 border-gray-200')}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold capitalize text-gray-700">{stage}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-600 shadow-sm">
                    {leadsByStage[stage]?.length ?? 0}
                  </span>
                </div>
              </div>
              <div className="space-y-2 rounded-b-lg bg-gray-50/50 p-2 min-h-[200px] border border-t-0 border-gray-200">
                {(leadsByStage[stage] ?? []).map((lead) => (
                  <KanbanCard key={lead.id} lead={lead} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
