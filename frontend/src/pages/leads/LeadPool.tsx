import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, UserCheck, AlertTriangle, Clock, Users, UserPlus, Copy } from 'lucide-react'
import { leadsApi } from '@/api/endpoints/leads'
import { huntersApi } from '@/api/endpoints/hunters'
import { territoriesApi } from '@/api/endpoints/territories'
import type { Lead, Hunter } from '@/types'
import LoadingState from '@/components/shared/LoadingState'
import EmptyState from '@/components/shared/EmptyState'
import { formatDate, formatCurrency, cn } from '@/lib/utils'

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
}

export default function LeadPool() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [source, setSource] = useState('')
  const [territoryId, setTerritoryId] = useState('')
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [showAssign, setShowAssign] = useState(false)
  const [selectedHunter, setSelectedHunter] = useState('')
  const [assignReason, setAssignReason] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['leads', 'pool', page, search, priority, source, territoryId],
    queryFn: () =>
      leadsApi.list({
        unassigned: true,
        page,
        page_size: 20,
        ...(search && { search }),
        ...(priority && { priority }),
        ...(source && { source }),
        ...(territoryId && { territory_id: territoryId }),
      }),
  })

  const { data: huntersData } = useQuery({
    queryKey: ['hunters'],
    queryFn: () => huntersApi.list({ page_size: 100 }),
  })

  const { data: territoriesData } = useQuery({
    queryKey: ['territories'],
    queryFn: territoriesApi.list,
  })

  const bulkAssign = useMutation({
    mutationFn: (payload: { lead_ids: string[]; hunter_id: string; reason?: string }) =>
      leadsApi.bulkAssign(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      setShowAssign(false)
      setSelectedLeads([])
      setSelectedHunter('')
      setAssignReason('')
    },
  })

  const leads: Lead[] = data?.items ?? []
  const hunters: Hunter[] = huntersData?.items ?? []
  const availableHunters = hunters.filter((h) => h.is_available && h.active_leads_count < h.max_active_leads)

  const toggleLead = (id: string) => {
    setSelectedLeads((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const toggleAll = () => {
    if (selectedLeads.length === leads.length) setSelectedLeads([])
    else setSelectedLeads(leads.map((l) => l.id))
  }

  const isOverdueSLA = (lead: Lead) => {
    if (!lead.assignment_sla_deadline) return false
    return new Date(lead.assignment_sla_deadline) < new Date()
  }

  const totalPages = Math.ceil((data?.total ?? 0) / 20)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lead Pool</h1>
          <p className="mt-1 text-sm text-gray-500">
            {data?.total ?? 0} unassigned leads waiting for assignment
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="btn-ghost inline-flex items-center gap-1.5 text-sm"
          >
            <Search className="h-4 w-4" /> Filters
          </button>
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
      </div>

      {/* Filters */}
      <div className={cn("space-y-3", !showFilters && "hidden")}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, company, email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="input pl-9 w-full"
            />
          </div>
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1) }} className="input">
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={source} onChange={(e) => { setSource(e.target.value); setPage(1) }} className="input">
            <option value="">All Sources</option>
            <option value="website">Website</option>
            <option value="referral">Referral</option>
            <option value="walk_in">Walk-in</option>
            <option value="event">Event</option>
            <option value="social_media">Social Media</option>
            <option value="cold_call">Cold Call</option>
            <option value="partner">Partner</option>
          </select>
          <select value={territoryId} onChange={(e) => { setTerritoryId(e.target.value); setPage(1) }} className="input">
            <option value="">All Territories</option>
            {(territoriesData ?? []).map((t: any) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          {(search || priority || source || territoryId) && (
            <button
              onClick={() => { setSearch(''); setPriority(''); setSource(''); setTerritoryId(''); setPage(1) }}
              className="text-sm text-red-500 hover:text-red-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Available Hunters Summary */}
      {availableHunters.length > 0 && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-emerald-700">
            <UserCheck className="h-4 w-4" />
            <span className="font-medium">{availableHunters.length} hunter{availableHunters.length !== 1 ? 's' : ''} available for assignment</span>
            <span className="text-emerald-500">·</span>
            <span className="truncate">{availableHunters.slice(0, 3).map((h) => h.full_name || h.employee_code).join(', ')}{availableHunters.length > 3 ? ` +${availableHunters.length - 3} more` : ''}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Loading leads..." />
      ) : !leads.length ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="No unassigned leads"
          description="All leads have been assigned to hunters."
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedLeads.length === leads.length && leads.length > 0}
                    onChange={toggleAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Company / Contact</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Source</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Priority</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Est. Value</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Location</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">SLA Deadline</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Created</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const overdue = isOverdueSLA(lead)
                return (
                  <tr
                    key={lead.id}
                    className={cn(
                      "border-b border-gray-100 hover:bg-gray-50/60",
                      overdue && "bg-red-50/30"
                    )}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(lead.id)}
                        onChange={() => toggleLead(lead.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <Link
                          to={`/leads/${lead.id}`}
                          className="font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          {lead.company_name || lead.contact_name}
                        </Link>
                        <p className="text-xs text-gray-500 mt-0.5">{lead.contact_name}</p>
                        {lead.duplicate_flag && (
                          <span className="inline-flex items-center gap-1 text-xs text-orange-600">
                            <Copy className="h-3 w-3" /> Possible duplicate
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-gray-600">{(lead.source || '-').replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize',
                        PRIORITY_COLORS[lead.priority] ?? 'bg-gray-100 text-gray-600'
                      )}>
                        {lead.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {lead.estimated_value ? formatCurrency(lead.estimated_value) : '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {[lead.location_city, lead.location_state].filter(Boolean).join(', ') || '-'}
                    </td>
                    <td className="px-4 py-3">
                      {lead.assignment_sla_deadline ? (
                        <span className={cn(
                          'text-xs font-medium',
                          overdue ? 'text-red-600 flex items-center gap-1' : 'text-gray-600'
                        )}>
                          {overdue && <AlertTriangle className="h-3 w-3" />}
                          {formatDate(lead.assignment_sla_deadline)}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(lead.created_at)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => { setSelectedLeads([lead.id]); setShowAssign(true) }}
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Assign
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
              <p className="text-sm text-gray-500">
                Page {page} of {totalPages} · {data?.total} total
              </p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-ghost text-sm disabled:opacity-50">Previous</button>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="btn-ghost text-sm disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bulk Assignment Dialog */}
      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAssign(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Assign Leads to Hunter</h3>
            <p className="mt-1 text-sm text-gray-500">
              {selectedLeads.length} lead{selectedLeads.length > 1 ? 's' : ''} selected
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Select Hunter</label>
                <select
                  value={selectedHunter}
                  onChange={(e) => setSelectedHunter(e.target.value)}
                  className="input w-full"
                >
                  <option value="">Choose a hunter...</option>
                  {hunters.map((h: Hunter) => {
                    const atCapacity = h.active_leads_count >= h.max_active_leads
                    return (
                      <option key={h.id} value={h.id} disabled={atCapacity}>
                        {h.full_name || h.employee_code} — {h.active_leads_count}/{h.max_active_leads} leads
                        {!h.is_available ? ' (unavailable)' : atCapacity ? ' (at capacity)' : ' ✓'}
                      </option>
                    )
                  })}
                </select>
                {selectedHunter && (() => {
                  const h = hunters.find((x) => x.id === selectedHunter)
                  if (!h) return null
                  const pct = Math.round((h.active_leads_count / h.max_active_leads) * 100)
                  return (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                        <span>Capacity</span><span>{h.active_leads_count}/{h.max_active_leads}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200">
                        <div className={cn("h-1.5 rounded-full", pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </div>
                  )
                })()}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Reason (optional)</label>
                <input
                  value={assignReason}
                  onChange={(e) => setAssignReason(e.target.value)}
                  placeholder="Reason for assignment..."
                  className="input w-full"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAssign(false)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => bulkAssign.mutate({ lead_ids: selectedLeads, hunter_id: selectedHunter, reason: assignReason || undefined })}
                disabled={!selectedHunter || bulkAssign.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {bulkAssign.isPending ? 'Assigning...' : `Assign to ${hunters.find((h) => h.id === selectedHunter)?.full_name || 'Hunter'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
