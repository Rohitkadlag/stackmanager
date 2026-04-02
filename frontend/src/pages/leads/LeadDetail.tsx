import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Phone, Mail, MapPin, Building2, Clock, Tag, MessageSquare,
  Send, RefreshCw, ChevronRight,
} from 'lucide-react'
import { leadsApi } from '@/api/endpoints/leads'
import { huntersApi } from '@/api/endpoints/hunters'
import type { Hunter } from '@/types'
import StatusBadge from '@/components/shared/StatusBadge'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, formatDate, formatDateTime, timeAgo, cn } from '@/lib/utils'

const STAGE_ORDER = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']

function StageProgress({ current }: { current: string }) {
  const idx = STAGE_ORDER.indexOf(current)
  const isTerminal = current === 'won' || current === 'lost'
  return (
    <div className="flex items-center gap-1">
      {STAGE_ORDER.filter((s) => s !== 'lost').map((stage, i) => {
        const isActive = i <= idx && !isTerminal
        const isCurrent = stage === current
        return (
          <div key={stage} className="flex items-center">
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors',
                isCurrent
                  ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                  : isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-500'
              )}
            >
              {i + 1}
            </div>
            {i < STAGE_ORDER.length - 2 && (
              <div className={cn('h-0.5 w-6', i < idx && !isTerminal ? 'bg-indigo-600' : 'bg-gray-200')} />
            )}
          </div>
        )
      })}
      <span className="ml-2 text-xs font-medium capitalize text-gray-500">{current}</span>
    </div>
  )
}

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [newStage, setNewStage] = useState('')
  const [showReassign, setShowReassign] = useState(false)
  const [reassignHunter, setReassignHunter] = useState('')
  const [reassignReason, setReassignReason] = useState('')
  const [activityType, setActivityType] = useState('note')
  const [activitySubject, setActivitySubject] = useState('')
  const [activityBody, setActivityBody] = useState('')

  const { data: lead, isLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn: () => leadsApi.get(id!),
    enabled: !!id,
  })

  const { data: activities } = useQuery({
    queryKey: ['lead-activities', id],
    queryFn: () => leadsApi.getActivities(id!),
    enabled: !!id,
  })

  const { data: huntersData } = useQuery({
    queryKey: ['hunters'],
    queryFn: () => huntersApi.list(),
    enabled: showReassign,
  })

  const stageMutation = useMutation({
    mutationFn: (stage: string) => leadsApi.updateStage(id!, { stage }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] })
      setNewStage('')
    },
  })

  const reassignMutation = useMutation({
    mutationFn: () =>
      leadsApi.reassign(id!, { new_hunter_id: reassignHunter, reason: reassignReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] })
      setShowReassign(false)
    },
  })

  const activityMutation = useMutation({
    mutationFn: () =>
      leadsApi.createActivity(id!, {
        activity_type: activityType,
        subject: activitySubject,
        body: activityBody,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead-activities', id] })
      setActivitySubject('')
      setActivityBody('')
    },
  })

  if (isLoading) return <LoadingState message="Loading lead..." />
  if (!lead) return <div className="text-center py-16 text-gray-500">Lead not found</div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Link to="/leads/pipeline" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50">
            <ArrowLeft className="h-4 w-4 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {lead.company_name || lead.contact_name}
            </h1>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge status={lead.stage} />
              <StatusBadge status={lead.priority} />
              {lead.duplicate_flag && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                  Duplicate
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowReassign(true)} className="btn-ghost inline-flex items-center gap-1.5 text-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Reassign
          </button>
        </div>
      </div>

      {/* Stage Progress */}
      <div className="card p-4">
        <p className="text-xs font-semibold uppercase text-gray-500 mb-3">Stage Progress</p>
        <StageProgress current={lead.stage} />
        <div className="mt-4 flex items-center gap-2">
          <select
            value={newStage}
            onChange={(e) => setNewStage(e.target.value)}
            className="input text-sm"
          >
            <option value="">Move to stage...</option>
            {STAGE_ORDER.map((s) => (
              <option key={s} value={s} disabled={s === lead.stage}>{s}</option>
            ))}
          </select>
          {newStage && (
            <button
              onClick={() => stageMutation.mutate(newStage)}
              disabled={stageMutation.isPending}
              className="btn-primary text-sm"
            >
              {stageMutation.isPending ? 'Updating...' : 'Update Stage'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Details */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
                  <Building2 className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Company</p>
                  <p className="text-sm font-medium text-gray-900">{lead.company_name || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
                  <Phone className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="text-sm font-medium text-gray-900">{lead.contact_phone || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
                  <Mail className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900">{lead.contact_email || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
                  <MapPin className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="text-sm font-medium text-gray-900">
                    {[lead.location_city, lead.location_state].filter(Boolean).join(', ') || '-'}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
              <div>
                <p className="text-xs text-gray-500">Source</p>
                <p className="text-sm font-medium text-gray-900 capitalize">{lead.source?.replace(/_/g, ' ')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estimated Value</p>
                <p className="text-sm font-bold text-gray-900">{formatCurrency(lead.estimated_value)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Created</p>
                <p className="text-sm font-medium text-gray-900">{formatDate(lead.created_at)}</p>
              </div>
            </div>
            {lead.product_interest?.length > 0 && (
              <div className="mt-4 border-t pt-4">
                <p className="text-xs text-gray-500 mb-2">Product Interest</p>
                <div className="flex flex-wrap gap-1.5">
                  {lead.product_interest.map((p) => (
                    <span key={p} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {lead.notes && (
              <div className="mt-4 border-t pt-4">
                <p className="text-xs text-gray-500 mb-1">Notes</p>
                <p className="text-sm text-gray-700">{lead.notes}</p>
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Activity Timeline</h2>
            <div className="space-y-4">
              {(activities ?? []).length === 0 ? (
                <p className="text-sm text-gray-400 py-4 text-center">No activities yet</p>
              ) : (
                (activities as any[]).map((a: any) => (
                  <div key={a.id} className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50">
                      <MessageSquare className="h-3.5 w-3.5 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900">{a.subject}</p>
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-gray-500">
                          {a.activity_type}
                        </span>
                      </div>
                      {a.body && <p className="mt-0.5 text-sm text-gray-600">{a.body}</p>}
                      <p className="mt-1 text-xs text-gray-400">{timeAgo(a.created_at)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add Activity */}
            <div className="mt-6 border-t pt-4">
              <p className="text-xs font-semibold uppercase text-gray-500 mb-3">Add Activity</p>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    className="input text-sm"
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="meeting">Meeting</option>
                    <option value="task">Task</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Subject"
                    value={activitySubject}
                    onChange={(e) => setActivitySubject(e.target.value)}
                    className="input flex-1 text-sm"
                  />
                </div>
                <textarea
                  placeholder="Details..."
                  value={activityBody}
                  onChange={(e) => setActivityBody(e.target.value)}
                  rows={2}
                  className="input w-full text-sm resize-none"
                />
                <button
                  onClick={() => activityMutation.mutate()}
                  disabled={!activitySubject || activityMutation.isPending}
                  className="btn-primary inline-flex items-center gap-1.5 text-sm disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {activityMutation.isPending ? 'Adding...' : 'Add Activity'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Side Panel */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-semibold uppercase text-gray-500 mb-3">Assignment</h3>
            {lead.assigned_hunter_id ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500">Assigned Hunter</p>
                  <p className="text-sm font-medium text-gray-900">{lead.assigned_hunter_id}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Assigned At</p>
                  <p className="text-sm text-gray-700">{formatDateTime(lead.assigned_at)}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-amber-600 font-medium">Unassigned</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold uppercase text-gray-500 mb-3">SLA Tracking</h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500">Assignment SLA</p>
                <p className="text-sm font-medium text-gray-900">
                  {lead.assignment_sla_deadline ? formatDateTime(lead.assignment_sla_deadline) : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">First Response SLA</p>
                <p className="text-sm font-medium text-gray-900">
                  {lead.first_response_sla_deadline ? formatDateTime(lead.first_response_sla_deadline) : 'N/A'}
                </p>
              </div>
              {lead.first_responded_at && (
                <div>
                  <p className="text-xs text-gray-500">First Response</p>
                  <p className="text-sm text-emerald-600 font-medium">
                    {formatDateTime(lead.first_responded_at)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {lead.tags?.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold uppercase text-gray-500 mb-3">Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {lead.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    <Tag className="h-3 w-3" /> {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reassign Dialog */}
      {showReassign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowReassign(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Reassign Lead</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Hunter</label>
                <select value={reassignHunter} onChange={(e) => setReassignHunter(e.target.value)} className="input w-full">
                  <option value="">Choose a hunter...</option>
                  {huntersData?.items?.map((h: Hunter) => (
                    <option key={h.id} value={h.id}>{h.full_name || h.employee_code}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <textarea
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  rows={2}
                  className="input w-full text-sm resize-none"
                  placeholder="Reason for reassignment..."
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowReassign(false)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => reassignMutation.mutate()}
                disabled={!reassignHunter || !reassignReason || reassignMutation.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {reassignMutation.isPending ? 'Reassigning...' : 'Reassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
