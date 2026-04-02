import { lazy, Suspense, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  MapPin, Store as StoreIcon, Plus, Users, Search,
  AlertTriangle, History, ChevronDown, ChevronUp, Map,
} from 'lucide-react'
import { territoriesApi } from '@/api/endpoints/territories'
import { huntersApi } from '@/api/endpoints/hunters'
import { analyticsApi } from '@/api/endpoints/analytics'
import type { Territory, Store, Hunter } from '@/types'
import LoadingState from '@/components/shared/LoadingState'
import { formatDate, timeAgo, cn } from '@/lib/utils'

const TerritoryMap = lazy(() => import('@/components/territories/TerritoryMap'))

export default function TerritoryAssignment() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'list' | 'map'>('list')
  const [showCreate, setShowCreate] = useState<'territory' | 'store' | null>(null)
  const [showAssign, setShowAssign] = useState<'territory' | 'store' | null>(null)
  const [form, setForm] = useState<Record<string, any>>({})
  const [search, setSearch] = useState('')
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null)

  const { data: territories, isLoading: loadingT } = useQuery({
    queryKey: ['territories'],
    queryFn: territoriesApi.list,
  })

  const { data: stores, isLoading: loadingS } = useQuery({
    queryKey: ['stores'],
    queryFn: () => territoriesApi.listStores(),
  })

  const { data: assignments } = useQuery({
    queryKey: ['assignments'],
    queryFn: () => territoriesApi.getAssignments(),
  })

  const { data: huntersData } = useQuery({
    queryKey: ['hunters'],
    queryFn: () => huntersApi.list(),
  })

  const createTerritory = useMutation({
    mutationFn: territoriesApi.create,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['territories'] }); setShowCreate(null); setForm({}) },
  })

  const createStore = useMutation({
    mutationFn: territoriesApi.createStore,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['stores'] }); setShowCreate(null); setForm({}) },
  })

  const assignTerritory = useMutation({
    mutationFn: territoriesApi.assignTerritory,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['assignments'] }); setShowAssign(null); setForm({}) },
  })

  const hunters: Hunter[] = huntersData?.items ?? []
  const assignmentList: any[] = assignments ?? []

  if (loadingT || loadingS) return <LoadingState message="Loading territories..." />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Territories & Stores</h1>
          <p className="mt-1 text-sm text-gray-500">Manage sales territories and store assignments</p>
        </div>
        <div className="flex gap-2">
          {/* Tab switcher */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden mr-2">
            <button
              onClick={() => setActiveTab('list')}
              className={cn('px-3 py-1.5 text-sm font-medium inline-flex items-center gap-1.5', activeTab === 'list' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50')}
            >
              <MapPin className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={cn('px-3 py-1.5 text-sm font-medium inline-flex items-center gap-1.5', activeTab === 'map' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50')}
            >
              <Map className="h-3.5 w-3.5" /> Map
            </button>
          </div>
          <button onClick={() => { setShowCreate('territory'); setForm({}) }} className="btn-primary inline-flex items-center gap-1.5 text-sm">
            <Plus className="h-4 w-4" /> Territory
          </button>
          <button onClick={() => { setShowCreate('store'); setForm({}) }} className="btn-secondary inline-flex items-center gap-1.5 text-sm">
            <Plus className="h-4 w-4" /> Store
          </button>
          <button onClick={() => { setShowAssign('territory'); setForm({}) }} className="btn-ghost inline-flex items-center gap-1.5 text-sm">
            <Users className="h-4 w-4" /> Assign Territory
          </button>
          <button onClick={() => { setShowAssign('store'); setForm({}) }} className="btn-ghost inline-flex items-center gap-1.5 text-sm">
            <StoreIcon className="h-4 w-4" /> Assign Store
          </button>
        </div>
      </div>

      {/* Map View */}
      {activeTab === 'map' && (
        <Suspense fallback={<LoadingState message="Loading map..." />}>
          <TerritoryMap
            territories={territories ?? []}
            stores={stores ?? []}
            hunters={hunters}
            assignments={assignmentList}
          />
        </Suspense>
      )}

      {/* List View */}
      {activeTab === 'list' && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Territories */}
        <div>
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-3 flex items-center gap-2">
            <MapPin className="h-4 w-4" /> Territories ({(territories ?? []).length})
          </h2>
          <div className="space-y-3">
            {(territories ?? []).map((t: Territory) => (
              <div key={t.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-500">
                      {t.code && `${t.code} · `}{t.region ?? 'No region'}
                    </p>
                  </div>
                  <span className={cn(
                    'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                    t.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                  )}>
                    {t.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
            {!(territories ?? []).length && (
              <p className="text-sm text-gray-400 text-center py-8">No territories created</p>
            )}
          </div>
        </div>

        {/* Stores */}
        <div>
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-3 flex items-center gap-2">
            <StoreIcon className="h-4 w-4" /> Stores ({(stores ?? []).length})
          </h2>
          <div className="space-y-3">
            {(stores ?? []).map((s: Store) => (
              <div key={s.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-500">
                      {s.code && `${s.code} · `}{s.channel && `${s.channel} · `}
                      {[s.city, s.state].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <span className={cn(
                    'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                    s.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                  )}>
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
            {!(stores ?? []).length && (
              <p className="text-sm text-gray-400 text-center py-8">No stores created</p>
            )}
          </div>
        </div>
      </div>}

      {/* Assignments Table */}
      {activeTab === 'list' && assignmentList.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Current Assignments</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Territory/Store</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Ownership</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Effective From</th>
                </tr>
              </thead>
              <tbody>
                {assignmentList.map((a: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5 font-medium text-gray-900">{a.territory_name ?? a.store_name ?? '-'}</td>
                    <td className="px-4 py-2.5 text-gray-700">{a.hunter_name ?? '-'}</td>
                    <td className="px-4 py-2.5 capitalize text-gray-600">{a.ownership_type ?? '-'}</td>
                    <td className="px-4 py-2.5 text-gray-600">{formatDate(a.effective_from)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Territory Dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCreate(null)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              Create {showCreate === 'territory' ? 'Territory' : 'Store'}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                <input value={form.code ?? ''} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input w-full" />
              </div>
              {showCreate === 'territory' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Region</label>
                  <input value={form.region ?? ''} onChange={(e) => setForm({ ...form, region: e.target.value })} className="input w-full" />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Channel</label>
                    <select value={form.channel ?? ''} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="input w-full">
                      <option value="">Select...</option>
                      <option value="retail">Retail</option>
                      <option value="wholesale">Wholesale</option>
                      <option value="online">Online</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                      <input value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input w-full" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                      <input value={form.state ?? ''} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input w-full" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Territory</label>
                    <select value={form.territory_id ?? ''} onChange={(e) => setForm({ ...form, territory_id: e.target.value })} className="input w-full">
                      <option value="">Select territory...</option>
                      {(territories ?? []).map((t: Territory) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowCreate(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => showCreate === 'territory' ? createTerritory.mutate(form) : createStore.mutate(form)}
                disabled={!form.name}
                className="btn-primary disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Dialog */}
      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAssign(null)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              Assign {showAssign === 'territory' ? 'Territory' : 'Store'} to Hunter
            </h3>

            {/* Conflict warning */}
            {form.hunter_id && form.territory_id && (
              (() => {
                const conflict = assignmentList.find(
                  (a: any) => a.territory_id === form.territory_id && a.hunter_id !== form.hunter_id && a.ownership_type === 'exclusive'
                )
                return conflict ? (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800">
                      <span className="font-semibold">Conflict detected:</span> this territory is exclusively assigned to {conflict.hunter_name ?? 'another hunter'}. Assigning will override existing ownership.
                    </p>
                  </div>
                ) : null
              })()
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hunter</label>
                <select value={form.hunter_id ?? ''} onChange={(e) => setForm({ ...form, hunter_id: e.target.value })} className="input w-full">
                  <option value="">Select hunter...</option>
                  {hunters.map((h) => (
                    <option key={h.id} value={h.id}>{h.full_name || h.email || h.employee_code}</option>
                  ))}
                </select>
              </div>
              {showAssign === 'territory' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Territory</label>
                  <select value={form.territory_id ?? ''} onChange={(e) => setForm({ ...form, territory_id: e.target.value })} className="input w-full">
                    <option value="">Select territory...</option>
                    {(territories ?? []).map((t: Territory) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Store</label>
                  <select value={form.store_id ?? ''} onChange={(e) => setForm({ ...form, store_id: e.target.value })} className="input w-full">
                    <option value="">Select store...</option>
                    {(stores ?? []).map((s: Store) => (
                      <option key={s.id} value={s.id}>{s.name} {s.city ? `(${s.city})` : ''}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ownership Type</label>
                <select value={form.ownership_type ?? 'exclusive'} onChange={(e) => setForm({ ...form, ownership_type: e.target.value })} className="input w-full">
                  <option value="exclusive">Exclusive</option>
                  <option value="shared">Shared</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Effective From</label>
                <input type="date" value={form.effective_from ?? ''} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional)</label>
                <input type="text" placeholder="e.g. Restructuring, performance..." value={form.reason ?? ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="input w-full" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAssign(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => assignTerritory.mutate({ ...form, assignment_type: showAssign })}
                disabled={!form.hunter_id || (!form.territory_id && !form.store_id) || assignTerritory.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {assignTerritory.isPending ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
