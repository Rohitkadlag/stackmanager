import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { LayoutGrid, List, Search, AlertTriangle, Clock } from 'lucide-react'
import { leadsApi } from '@/api/endpoints/leads'
import { huntersApi } from '@/api/endpoints/hunters'
import { territoriesApi } from '@/api/endpoints/territories'
import type { Lead } from '@/types'
import DataTable from '@/components/shared/DataTable'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, timeAgo, cn } from '@/lib/utils'

const STAGES = ['all', 'new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
const STAGE_BG: Record<string, string> = {
  new: 'border-blue-300',
  contacted: 'border-purple-300',
  qualified: 'border-amber-300',
  proposal: 'border-yellow-300',
  negotiation: 'border-orange-300',
  won: 'border-emerald-400',
  lost: 'border-red-300',
}
const STAGE_HEADER: Record<string, string> = {
  new: 'bg-blue-50',
  contacted: 'bg-purple-50',
  qualified: 'bg-amber-50',
  proposal: 'bg-yellow-50',
  negotiation: 'bg-orange-50',
  won: 'bg-emerald-50',
  lost: 'bg-red-50',
}
const PRIORITY_DOT: Record<string, string> = {
  urgent: 'bg-red-500',
  high: 'bg-orange-400',
  medium: 'bg-yellow-400',
  low: 'bg-gray-400',
}

function isStale(lead: Lead): boolean {
  if (!lead.updated_at) return false
  const days = (Date.now() - new Date(lead.updated_at).getTime()) / (1000 * 60 * 60 * 24)
  return days >= 7 && !['won', 'lost'].includes(lead.stage)
}

function ageInDays(dateStr?: string): number {
  if (!dateStr) return 0
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24))
}

const columns: ColumnDef<Lead, any>[] = [
  {
    accessorKey: 'company_name',
    header: 'Company / Contact',
    cell: ({ row }) => {
      const lead = row.original
      const stale = isStale(lead)
      return (
        <div>
          <Link to={`/leads/${lead.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
            {lead.company_name || lead.contact_name}
          </Link>
          <p className="text-xs text-gray-500">{lead.contact_name}</p>
          {stale && (
            <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 font-medium">
              <Clock className="h-3 w-3" /> Stale
            </span>
          )}
        </div>
      )
    },
  },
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
    id: 'age',
    header: 'Age',
    cell: ({ row }) => {
      const days = ageInDays(row.original.created_at)
      return (
        <span className={cn('text-xs font-medium', days > 30 ? 'text-red-600' : days > 14 ? 'text-amber-600' : 'text-gray-500')}>
          {days}d
        </span>
      )
    },
  },
  {
    accessorKey: 'updated_at',
    header: 'Last Updated',
    cell: ({ getValue }) => (
      <span className={cn('text-xs', isStale({ updated_at: getValue() as string, stage: '' } as Lead) ? 'text-amber-600 font-medium' : 'text-gray-500')}>
        {timeAgo(getValue() as string)}
      </span>
    ),
  },
]

function KanbanCard({ lead }: { lead: Lead }) {
  const stale = isStale(lead)
  const ageDays = ageInDays(lead.created_at)
  return (
    <Link
      to={`/leads/${lead.id}`}
      className={cn(
        'block rounded-lg border bg-white p-3 shadow-sm transition-shadow hover:shadow-md',
        stale ? 'border-amber-300' : 'border-gray-200'
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <p className="font-medium text-sm text-gray-900 truncate flex-1">
          {lead.company_name || lead.contact_name}
        </p>
        <span className={cn('h-2 w-2 mt-1.5 rounded-full flex-shrink-0', PRIORITY_DOT[lead.priority] ?? 'bg-gray-300')} title={lead.priority} />
      </div>
      <p className="text-xs text-gray-500 mt-0.5 truncate">{lead.contact_name}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className={cn('text-xs', ageDays > 30 ? 'text-red-600 font-semibold' : ageDays > 14 ? 'text-amber-600 font-medium' : 'text-gray-400')}>
          {ageDays}d old
        </span>
        <span className="text-xs font-medium text-gray-700">
          {lead.estimated_value ? formatCurrency(lead.estimated_value) : '—'}
        </span>
      </div>
      {stale && (
        <div className="mt-1.5 flex items-center gap-1 text-xs text-amber-600 font-medium">
          <AlertTriangle className="h-3 w-3" /> Stale · {timeAgo(lead.updated_at)}
        </div>
      )}
    </Link>
  )
}

export default function LeadPipeline() {
  const [activeStage, setActiveStage] = useState('all')
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [search, setSearch] = useState('')
  const [hunterId, setHunterId] = useState('')
  const [territoryId, setTerritoryId] = useState('')
  const [staleOnly, setStaleOnly] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['leads', 'pipeline', activeStage, search, page, hunterId, territoryId, staleOnly],
    queryFn: () =>
      leadsApi.list({
        page,
        page_size: view === 'kanban' ? 200 : 50,
        ...(activeStage !== 'all' && { stage: activeStage }),
        ...(search && { search }),
        ...(hunterId && { hunter_id: hunterId }),
        ...(territoryId && { territory_id: territoryId }),
        ...(staleOnly && { stale: true }),
      }),
  })

  const { data: huntersData } = useQuery({
    queryKey: ['hunters', 'list-all'],
    queryFn: () => huntersApi.list({ page_size: 100 }),
  })

  const { data: territoriesData } = useQuery({
    queryKey: ['territories'],
    queryFn: territoriesApi.list,
  })

  const leads: Lead[] = data?.items ?? []

  const leadsByStage = leads.reduce<Record<string, Lead[]>>((acc, lead) => {
    if (!acc[lead.stage]) acc[lead.stage] = []
    acc[lead.stage].push(lead)
    return acc
  }, {})

  const stageValue = (stage: string) =>
    (leadsByStage[stage] ?? []).reduce((s, l) => s + (l.estimated_value ?? 0), 0)

  const staleCount = leads.filter(isStale).length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
          <p className="mt-1 text-sm text-gray-500">
            {data?.total ?? 0} leads · {staleCount > 0 && <span className="text-amber-600 font-medium">{staleCount} stale</span>}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
          <button onClick={() => setView('list')} className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', view === 'list' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100')}>
            <List className="h-4 w-4" />
          </button>
          <button onClick={() => setView('kanban')} className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', view === 'kanban' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100')}>
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search leads..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-9 w-full" />
        </div>
        <select value={hunterId} onChange={(e) => { setHunterId(e.target.value); setPage(1) }} className="input">
          <option value="">All Hunters</option>
          {(huntersData?.items ?? []).map((h: any) => (
            <option key={h.id} value={h.id}>{h.full_name || h.employee_code}</option>
          ))}
        </select>
        <select value={territoryId} onChange={(e) => { setTerritoryId(e.target.value); setPage(1) }} className="input">
          <option value="">All Territories</option>
          {(territoriesData ?? []).map((t: any) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 cursor-pointer text-sm text-gray-700">
          <input type="checkbox" checked={staleOnly} onChange={(e) => { setStaleOnly(e.target.checked); setPage(1) }} className="rounded border-gray-300" />
          Stale only
        </label>
        <div className="flex flex-wrap gap-1">
          {STAGES.map((stage) => (
            <button key={stage} onClick={() => { setActiveStage(stage); setPage(1) }}
              className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium capitalize transition-colors',
                activeStage === stage ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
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
          data={leads}
          pagination={{ page, pageSize: 50, total: data?.total ?? 0, onPageChange: setPage }}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.filter((s) => s !== 'all').map((stage) => {
            const stageLeads = leadsByStage[stage] ?? []
            const val = stageValue(stage)
            const staleInStage = stageLeads.filter(isStale).length
            return (
              <div key={stage} className="flex-shrink-0 w-64">
                <div className={cn('rounded-t-lg border-t-[3px] px-3 py-2', STAGE_HEADER[stage] ?? 'bg-gray-50', STAGE_BG[stage] ?? 'border-gray-300')}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-gray-600">{stage}</h3>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-gray-700 shadow-sm">{stageLeads.length}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{formatCurrency(val)}{staleInStage > 0 && <span className="ml-2 text-amber-600">· {staleInStage} stale</span>}</p>
                </div>
                <div className="space-y-2 rounded-b-lg bg-gray-50/60 p-2 min-h-[120px] max-h-[500px] overflow-y-auto border border-t-0 border-gray-200">
                  {stageLeads.map((lead) => <KanbanCard key={lead.id} lead={lead} />)}
                  {stageLeads.length === 0 && <p className="py-4 text-center text-xs text-gray-400">No leads</p>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
