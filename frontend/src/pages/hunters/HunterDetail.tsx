import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Users, Trophy, TrendingUp, Clock,
  Target, MessageSquare, MapPin, Store, AlertTriangle, Send,
} from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import type { Lead } from '@/types'
import { huntersApi } from '@/api/endpoints/hunters'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, timeAgo, cn } from '@/lib/utils'

export default function HunterDetail() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [coachingNote, setCoachingNote] = useState('')
  const [showAddNote, setShowAddNote] = useState(false)

  const { data: hunter, isLoading } = useQuery({
    queryKey: ['hunter', id],
    queryFn: () => huntersApi.get(id!),
    enabled: !!id,
  })

  const { data: performance } = useQuery({
    queryKey: ['hunter-performance', id],
    queryFn: () => huntersApi.getPerformance(id!),
    enabled: !!id,
  })

  const { data: leads } = useQuery({
    queryKey: ['hunter-leads', id],
    queryFn: () => huntersApi.getLeads(id!),
    enabled: !!id,
  })

  const addNote = useMutation({
    mutationFn: () => huntersApi.addCoachingNote?.(id!, coachingNote),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hunter', id] })
      setCoachingNote('')
      setShowAddNote(false)
    },
  })

  if (isLoading) return <LoadingState message="Loading hunter..." />
  if (!hunter) return <div className="py-16 text-center text-gray-500">Hunter not found</div>

  const perf = performance ?? {}
  const snapshots = perf.snapshots ?? []
  const hunterLeads: Lead[] = leads?.items ?? leads ?? []
  const staleLeads = hunterLeads.filter((l: Lead) => {
    if (!l.updated_at || ['won', 'lost'].includes(l.stage)) return false
    return (Date.now() - new Date(l.updated_at).getTime()) / (1000 * 60 * 60 * 24) >= 7
  })

  const kpis = [
    { label: 'Active Leads', value: hunter.active_leads_count, icon: Target, color: 'bg-blue-100 text-blue-600' },
    { label: 'Leads Won', value: perf.total_won ?? 0, icon: TrendingUp, color: 'bg-emerald-100 text-emerald-600' },
    { label: 'Conversion', value: `${(perf.conversion_rate ?? 0).toFixed(1)}%`, icon: Trophy, color: 'bg-amber-100 text-amber-600' },
    { label: 'Avg Response', value: perf.avg_response_hours ? `${perf.avg_response_hours.toFixed(1)}h` : 'N/A', icon: Clock, color: 'bg-purple-100 text-purple-600' },
    { label: 'Revenue', value: formatCurrency(perf.total_revenue ?? 0), icon: TrendingUp, color: 'bg-indigo-100 text-indigo-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link to="/hunters" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4 text-gray-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
              {(hunter.full_name || hunter.email || 'H')[0].toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{hunter.full_name || hunter.email || 'Hunter'}</h1>
              <p className="text-sm text-gray-500">{hunter.employee_code && `${hunter.employee_code} · `}Capacity: {hunter.active_leads_count}/{hunter.max_active_leads}</p>
            </div>
            {hunter.is_available && hunter.active_leads_count < hunter.max_active_leads ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">Available</span>
            ) : (
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">At Capacity</span>
            )}
          </div>
        </div>
        <Link to="/analytics/hunters" className="btn-ghost text-sm inline-flex items-center gap-1.5">
          <Users className="h-4 w-4" /> Team Analytics
        </Link>
      </div>

      {/* Stale alert */}
      {staleLeads.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800"><span className="font-semibold">{staleLeads.length} stale lead{staleLeads.length > 1 ? 's' : ''}</span> — no activity for 7+ days</p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg mb-2', kpi.color)}>
              <kpi.icon className="h-4 w-4" />
            </div>
            <p className="text-xs text-gray-500">{kpi.label}</p>
            <p className="text-lg font-bold text-gray-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Chart */}
        <div className="lg:col-span-2 card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Performance Over Time</h2>
          {snapshots.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={snapshots}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="period_label" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <Tooltip />
                <Line type="monotone" dataKey="leads_won" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Leads Won" />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Revenue" yAxisId={0} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-gray-400">No performance data available</p>
          )}
        </div>

        {/* Profile + Coaching */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold uppercase text-gray-500 mb-3">Profile</h2>
            <div className="space-y-3">
              <div><p className="text-xs text-gray-500">Email</p><p className="text-sm font-medium text-gray-900">{hunter.email || '-'}</p></div>
              <div><p className="text-xs text-gray-500">Max Leads</p><p className="text-sm font-medium text-gray-900">{hunter.max_active_leads}</p></div>
              {hunter.territory_name && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  <div><p className="text-xs text-gray-500">Territory</p><p className="text-sm font-medium text-gray-900">{hunter.territory_name}</p></div>
                </div>
              )}
              {hunter.store_name && (
                <div className="flex items-center gap-2">
                  <Store className="h-3.5 w-3.5 text-gray-400" />
                  <div><p className="text-xs text-gray-500">Store</p><p className="text-sm font-medium text-gray-900">{hunter.store_name}</p></div>
                </div>
              )}
              {hunter.specializations?.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Specializations</p>
                  <div className="flex flex-wrap gap-1">
                    {hunter.specializations.map((s: string) => (
                      <span key={s} className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              <div><p className="text-xs text-gray-500">Joined</p><p className="text-sm text-gray-900">{formatDate(hunter.created_at)}</p></div>
            </div>
          </div>

          {/* Coaching Notes */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold uppercase text-gray-500 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> Coaching Notes
              </h2>
              <button onClick={() => setShowAddNote((v) => !v)} className="text-xs text-indigo-600 hover:underline">
                {showAddNote ? 'Cancel' : '+ Add'}
              </button>
            </div>
            {showAddNote && (
              <div className="space-y-2 mb-3">
                <textarea
                  value={coachingNote}
                  onChange={(e) => setCoachingNote(e.target.value)}
                  rows={3}
                  placeholder="Enter coaching note..."
                  className="input w-full text-sm resize-none"
                />
                <button
                  onClick={() => addNote.mutate()}
                  disabled={!coachingNote.trim() || addNote.isPending}
                  className="btn-primary text-xs py-1.5 inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Send className="h-3 w-3" /> {addNote.isPending ? 'Saving...' : 'Save Note'}
                </button>
              </div>
            )}
            {(hunter.coaching_notes ?? []).length === 0 && !showAddNote ? (
              <p className="text-xs text-gray-400">No coaching notes yet</p>
            ) : (
              <div className="space-y-2">
                {(hunter.coaching_notes ?? []).slice(0, 3).map((note: any, i: number) => (
                  <div key={i} className="rounded bg-gray-50 px-3 py-2">
                    <p className="text-xs text-gray-700">{note.content ?? note}</p>
                    {note.created_at && <p className="text-xs text-gray-400 mt-1">{timeAgo(note.created_at)}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Current Leads */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase text-gray-500">
            Current Leads ({hunterLeads.length})
            {staleLeads.length > 0 && <span className="ml-2 text-amber-600">· {staleLeads.length} stale</span>}
          </h2>
        </div>
        {hunterLeads.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">No active leads</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Company</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Stage</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Priority</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Value</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Last Update</th>
                </tr>
              </thead>
              <tbody>
                {hunterLeads.map((lead: Lead) => {
                  const isStale = lead.updated_at && !['won','lost'].includes(lead.stage) && (Date.now() - new Date(lead.updated_at).getTime()) / (1000 * 60 * 60 * 24) >= 7
                  return (
                    <tr key={lead.id} className={cn('border-b border-gray-100 hover:bg-gray-50/60', isStale && 'bg-amber-50/30')}>
                      <td className="px-4 py-2.5">
                        <Link to={`/leads/${lead.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                          {lead.company_name || lead.contact_name || '-'}
                        </Link>
                        {isStale && <span className="ml-1.5 text-xs text-amber-600">· stale</span>}
                      </td>
                      <td className="px-4 py-2.5"><StatusBadge status={lead.stage} /></td>
                      <td className="px-4 py-2.5"><StatusBadge status={lead.priority} /></td>
                      <td className="px-4 py-2.5 text-right text-gray-700">{formatCurrency(lead.estimated_value)}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500">{timeAgo(lead.updated_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
