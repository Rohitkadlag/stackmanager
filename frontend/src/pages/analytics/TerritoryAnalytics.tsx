import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import { MapPin, TrendingUp, DollarSign, Store } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, cn } from '@/lib/utils'

const PERIODS = [
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
  { label: '180d', value: 180 },
  { label: '1y', value: 365 },
]

export default function TerritoryAnalytics() {
  const [periodDays, setPeriodDays] = useState(90)

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'territories', periodDays],
    queryFn: () => analyticsApi.territories({ period_days: periodDays }),
  })

  if (isLoading) return <LoadingState message="Loading territory analytics..." />

  const analytics = data ?? {}
  const territories = analytics.territories ?? []
  const storeBreakdown: any[] = analytics.store_breakdown ?? []
  const totalTerritories = analytics.total_territories ?? territories.length

  const topTerritory = territories.length > 0
    ? territories.reduce((a: any, b: any) => ((a.revenue ?? 0) > (b.revenue ?? 0) ? a : b))
    : null

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Territory Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Performance breakdown by sales territory</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
          {PERIODS.map((p) => (
            <button key={p.value} onClick={() => setPeriodDays(p.value)}
              className={cn('rounded px-3 py-1 text-xs font-medium transition-colors', periodDays === p.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800')}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
            <MapPin className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Territories</p>
            <p className="text-xl font-bold text-gray-900">{totalTerritories}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Top Territory</p>
            <p className="text-xl font-bold text-gray-900 truncate">{topTerritory?.name ?? '-'}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
            <DollarSign className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Revenue</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(analytics.total_revenue ?? 0)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Territory */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Revenue by Territory</h2>
          {territories.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={territories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => formatCurrency(v)} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-400">No data available</p>
          )}
        </div>

        {/* Conversion Rate by Territory */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Conversion Rate by Territory</h2>
          {territories.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={territories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(v: number) => `${v.toFixed(1)}%`} />
                <Bar dataKey="conversion_rate" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-400">No data available</p>
          )}
        </div>
      </div>

      {/* Territory Performance Table */}
      {territories.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Territory Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Territory</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Total Leads</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Won</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Conversion</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {territories.map((t: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5 font-medium text-gray-900">{t.name}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{t.total_leads ?? 0}</td>
                    <td className="px-4 py-2.5 text-right text-emerald-700 font-medium">{t.won_leads ?? 0}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{(t.conversion_rate ?? 0).toFixed(1)}%</td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900">{formatCurrency(t.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Store Breakdown */}
      {storeBreakdown.length > 0 && (
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
            <Store className="h-4 w-4" /> Store Breakdown
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Store</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Territory</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Channel</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Orders</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Revenue</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Avg Order</th>
                </tr>
              </thead>
              <tbody>
                {storeBreakdown.map((s: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5 font-medium text-gray-900">{s.store_name ?? s.name}</td>
                    <td className="px-4 py-2.5 text-gray-600">{s.territory_name ?? '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600 capitalize">{s.channel ?? '—'}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{s.order_count ?? 0}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900">{formatCurrency(s.revenue ?? 0)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-600">{formatCurrency(s.avg_order_value ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
