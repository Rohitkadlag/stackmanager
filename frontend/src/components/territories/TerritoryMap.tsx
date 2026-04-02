import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Territory, Store, Hunter } from '@/types'
import { cn } from '@/lib/utils'

const CITY_COORDS: Record<string, [number, number]> = {
  'Delhi': [28.6139, 77.209],
  'New Delhi': [28.6448, 77.2167],
  'Mumbai': [19.076, 72.8777],
  'Pune': [18.5204, 73.8567],
  'Bangalore': [12.9716, 77.5946],
  'Chennai': [13.0827, 80.2707],
  'Hyderabad': [17.385, 78.4867],
  'Jaipur': [26.9124, 75.7873],
  'Jodhpur': [26.2389, 73.0243],
  'Surat': [21.1702, 72.8311],
  'Ahmedabad': [23.0225, 72.5714],
  'Lucknow': [26.8467, 80.9462],
  'Kolkata': [22.5726, 88.3639],
  'Nagpur': [21.1458, 79.0882],
  'Pan India': [22.5937, 78.9629],
}

const CHANNEL_COLORS: Record<string, string> = {
  retail: '#3b82f6',
  wholesale: '#f59e0b',
  online: '#8b5cf6',
}

const TERRITORY_PALETTE = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
]

function makeCircleIcon(color: string) {
  const size = 18
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 2}" fill="${color}" stroke="white" stroke-width="2"/></svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] })
}

function makeHunterIcon(available: boolean) {
  const color = available ? '#6366f1' : '#94a3b8'
  const s = 24
  // Person silhouette in a circle
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
    <circle cx="${s/2}" cy="${s/2}" r="${s/2-1}" fill="${color}" stroke="white" stroke-width="2"/>
    <circle cx="${s/2}" cy="${s/2-4}" r="4" fill="white"/>
    <ellipse cx="${s/2}" cy="${s/2+5}" rx="6" ry="4" fill="white"/>
  </svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [s, s], iconAnchor: [s/2, s/2], popupAnchor: [0, -s/2] })
}

interface Props {
  territories: Territory[]
  stores: Store[]
  hunters?: Hunter[]
  assignments?: any[]
}

export default function TerritoryMap({ territories, stores, hunters = [], assignments = [] }: Props) {
  const mapRef = useRef<L.Map | null>(null)
  const mapDivRef = useRef<HTMLDivElement>(null)
  const storeLayerRef = useRef<L.LayerGroup | null>(null)
  const hunterLayerRef = useRef<L.LayerGroup | null>(null)

  const [selectedTerritory, setSelectedTerritory] = useState<string | 'all'>('all')
  const [selectedChannel, setSelectedChannel] = useState<string | 'all'>('all')
  const [showHunters, setShowHunters] = useState(true)
  const [showStores, setShowStores] = useState(true)

  const territoryColorMap = useMemo(() => {
    const m: Record<string, string> = {}
    territories.forEach((t, i) => { m[t.id] = TERRITORY_PALETTE[i % TERRITORY_PALETTE.length] })
    return m
  }, [territories])

  const storesWithCoords = useMemo(() => {
    const jitter = () => (Math.random() - 0.5) * 0.18
    return stores.map((s) => {
      const c = CITY_COORDS[s.city ?? '']
      if (!c) return null
      return { store: s, lat: c[0] + jitter(), lng: c[1] + jitter() }
    }).filter(Boolean) as { store: Store; lat: number; lng: number }[]
  }, [stores])

  // Resolve hunter positions: prefer base_city, fall back to territory assignment → store city
  const huntersWithCoords = useMemo(() => {
    const jitter = () => (Math.random() - 0.5) * 0.25
    return hunters.map((h) => {
      // 1. Use base_city if available
      if (h.base_city && CITY_COORDS[h.base_city]) {
        const c = CITY_COORDS[h.base_city]
        const territoryName = assignments.find((a: any) => a.hunter_id === h.id)?.territory_name
        return { hunter: h, lat: c[0] + jitter(), lng: c[1] + jitter(), territoryName }
      }
      // 2. Fallback: territory assignment → store city
      const hunterAssignments = assignments.filter((a: any) => a.hunter_id === h.id)
      for (const a of hunterAssignments) {
        const store = stores.find((s) => s.territory_id === a.territory_id && CITY_COORDS[s.city ?? ''])
        if (store) {
          const c = CITY_COORDS[store.city!]
          return { hunter: h, lat: c[0] + jitter(), lng: c[1] + jitter(), territoryName: a.territory_name }
        }
      }
      return null
    }).filter(Boolean) as { hunter: Hunter; lat: number; lng: number; territoryName: string | undefined }[]
  }, [hunters, assignments, stores])

  // Init map once
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return
    const map = L.map(mapDivRef.current, { center: [22, 79], zoom: 5 })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    storeLayerRef.current = L.layerGroup().addTo(map)
    hunterLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  // Re-render store markers on filter change
  useEffect(() => {
    if (!storeLayerRef.current || !mapRef.current) return
    storeLayerRef.current.clearLayers()
    if (!showStores) return

    const filtered = storesWithCoords.filter((s) => {
      if (selectedTerritory !== 'all' && s.store.territory_id !== selectedTerritory) return false
      if (selectedChannel !== 'all' && s.store.channel !== selectedChannel) return false
      return true
    })

    const bounds: [number, number][] = []
    filtered.forEach(({ store, lat, lng }) => {
      const color = CHANNEL_COLORS[store.channel ?? ''] ?? '#6b7280'
      const territory = territories.find((t) => t.id === store.territory_id)
      const marker = L.marker([lat, lng], { icon: makeCircleIcon(color) })
      marker.bindPopup(`
        <div style="min-width:160px;font-family:sans-serif">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0"></span>
            <p style="font-weight:600;font-size:13px;margin:0">${store.name}</p>
          </div>
          ${store.code ? `<p style="font-size:11px;color:#6b7280;margin:0 0 6px">${store.code}</p>` : ''}
          <table style="font-size:11px;width:100%;border-collapse:collapse">
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Channel</td><td style="font-weight:500;text-transform:capitalize">${store.channel ?? '—'}</td></tr>
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">City</td><td>${store.city ?? '—'}</td></tr>
            ${territory ? `<tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Territory</td><td>${territory.name}</td></tr>` : ''}
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Status</td><td style="color:${store.is_active ? '#059669' : '#9ca3af'};font-weight:500">${store.is_active ? 'Active' : 'Inactive'}</td></tr>
          </table>
        </div>
      `)
      storeLayerRef.current!.addLayer(marker)
      bounds.push([lat, lng])
    })

    if (bounds.length > 0) {
      mapRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 9 })
    }
  }, [storesWithCoords, selectedTerritory, selectedChannel, territories, showStores])

  // Re-render hunter markers
  useEffect(() => {
    if (!hunterLayerRef.current) return
    hunterLayerRef.current.clearLayers()
    if (!showHunters) return

    const filtered = huntersWithCoords.filter(({ hunter }) => {
      if (selectedTerritory !== 'all') {
        const hunterTerritories = assignments.filter((a: any) => a.hunter_id === hunter.id).map((a: any) => a.territory_id)
        if (!hunterTerritories.includes(selectedTerritory)) return false
      }
      return true
    })

    filtered.forEach(({ hunter, lat, lng, territoryName }) => {
      const marker = L.marker([lat, lng], { icon: makeHunterIcon(hunter.is_available), zIndexOffset: 1000 })
      const statusColor = hunter.is_available ? '#6366f1' : '#94a3b8'
      const activePct = hunter.max_active_leads > 0
        ? Math.round((hunter.active_leads_count / hunter.max_active_leads) * 100)
        : 0
      marker.bindPopup(`
        <div style="min-width:170px;font-family:sans-serif">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
            <div style="width:28px;height:28px;border-radius:50%;background:${statusColor};display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><circle cx="12" cy="7" r="5"/><path d="M3 21c0-4.5 4-8 9-8s9 3.5 9 8"/></svg>
            </div>
            <div>
              <p style="font-weight:600;font-size:13px;margin:0">${hunter.full_name ?? hunter.email ?? 'Hunter'}</p>
              ${hunter.employee_code ? `<p style="font-size:10px;color:#6b7280;margin:0">${hunter.employee_code}</p>` : ''}
            </div>
          </div>
          <table style="font-size:11px;width:100%;border-collapse:collapse">
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Territory</td><td style="font-weight:500">${territoryName ?? '—'}</td></tr>
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Status</td><td style="color:${hunter.is_available ? '#6366f1' : '#94a3b8'};font-weight:500">${hunter.is_available ? 'Available' : 'Busy'}</td></tr>
            <tr><td style="color:#9ca3af;padding:1px 6px 1px 0">Active Leads</td><td>${hunter.active_leads_count} / ${hunter.max_active_leads} (${activePct}%)</td></tr>
          </table>
          <div style="margin-top:6px;background:#f1f5f9;border-radius:4px;height:5px;overflow:hidden">
            <div style="background:${activePct > 80 ? '#ef4444' : '#6366f1'};height:100%;width:${Math.min(activePct, 100)}%"></div>
          </div>
        </div>
      `)
      hunterLayerRef.current!.addLayer(marker)
    })
  }, [huntersWithCoords, selectedTerritory, showHunters, assignments])

  // Sync layer visibility
  useEffect(() => {
    if (!mapRef.current || !storeLayerRef.current || !hunterLayerRef.current) return
    if (showStores) mapRef.current.addLayer(storeLayerRef.current)
    else mapRef.current.removeLayer(storeLayerRef.current)
    if (showHunters) mapRef.current.addLayer(hunterLayerRef.current)
    else mapRef.current.removeLayer(hunterLayerRef.current)
  }, [showStores, showHunters])

  const channels = ['retail', 'wholesale', 'online']
  const totalVisible = storesWithCoords.filter((s) => {
    if (selectedTerritory !== 'all' && s.store.territory_id !== selectedTerritory) return false
    if (selectedChannel !== 'all' && s.store.channel !== selectedChannel) return false
    return true
  }).length

  return (
    <div className="flex gap-4 h-[600px]">
      {/* Sidebar */}
      <div className="w-56 flex-shrink-0 flex flex-col gap-3 overflow-y-auto">

        {/* Layers toggle */}
        <div className="card p-3">
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Layers</p>
          <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer mb-1.5">
            <input type="checkbox" checked={showStores} onChange={(e) => setShowStores(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600" />
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500 flex-shrink-0" />
            Stores ({storesWithCoords.length})
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
            <input type="checkbox" checked={showHunters} onChange={(e) => setShowHunters(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600" />
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-500 flex-shrink-0" />
            Hunters ({huntersWithCoords.length})
          </label>
        </div>

        {/* Territory filter */}
        <div className="card p-3">
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Territories</p>
          <button
            onClick={() => setSelectedTerritory('all')}
            className={cn('w-full text-left px-2 py-1.5 rounded text-xs font-medium mb-1',
              selectedTerritory === 'all' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-100 text-gray-700')}
          >
            All territories
          </button>
          {territories.map((t) => {
            const storeCount = stores.filter((s) => s.territory_id === t.id).length
            const hunterCount = assignments.filter((a: any) => a.territory_id === t.id).length
            return (
              <button key={t.id}
                onClick={() => setSelectedTerritory(selectedTerritory === t.id ? 'all' : t.id)}
                className={cn('w-full text-left px-2 py-1.5 rounded text-xs mb-0.5 flex items-center gap-2',
                  selectedTerritory === t.id ? 'bg-gray-900 text-white' : 'hover:bg-gray-100 text-gray-700')}
              >
                <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: territoryColorMap[t.id] }} />
                <span className="flex-1 truncate">{t.name}</span>
                <span className={cn('text-[10px]', selectedTerritory === t.id ? 'text-gray-300' : 'text-gray-400')}>
                  {storeCount}s {hunterCount}h
                </span>
              </button>
            )
          })}
        </div>

        {/* Channel filter */}
        <div className="card p-3">
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Channel</p>
          <button onClick={() => setSelectedChannel('all')}
            className={cn('w-full text-left px-2 py-1.5 rounded text-xs font-medium mb-1',
              selectedChannel === 'all' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-100 text-gray-700')}
          >All channels</button>
          {channels.map((ch) => (
            <button key={ch} onClick={() => setSelectedChannel(selectedChannel === ch ? 'all' : ch)}
              className={cn('w-full text-left px-2 py-1.5 rounded text-xs mb-0.5 flex items-center gap-2',
                selectedChannel === ch ? 'bg-gray-900 text-white' : 'hover:bg-gray-100 text-gray-700')}
            >
              <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ background: CHANNEL_COLORS[ch] }} />
              <span className="capitalize">{ch}</span>
              <span className="ml-auto text-gray-400 text-[10px]">{stores.filter((s) => s.channel === ch).length}</span>
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="card p-3">
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Legend</p>
          <div className="space-y-1.5">
            {[['retail', '#3b82f6'], ['wholesale', '#f59e0b'], ['online', '#8b5cf6']].map(([ch, col]) => (
              <div key={ch} className="flex items-center gap-2 text-xs text-gray-600">
                <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: col }} />
                <span className="capitalize">{ch} store</span>
              </div>
            ))}
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-500" />
              Hunter (available)
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-400" />
              Hunter (busy)
            </div>
          </div>
          <p className="text-[10px] text-gray-400 mt-2">{totalVisible} stores · {huntersWithCoords.length} hunters</p>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 rounded-xl overflow-hidden border border-gray-200 shadow-sm">
        <div ref={mapDivRef} style={{ height: '100%', width: '100%' }} />
      </div>
    </div>
  )
}
