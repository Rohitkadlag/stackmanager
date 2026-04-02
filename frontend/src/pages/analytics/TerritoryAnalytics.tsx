import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import { MapPin, TrendingUp } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency } from '@/lib/utils'

export default function TerritoryAnalytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'territories'],
    queryFn: analyticsApi.territories,
  })

  if (isLoading) return <LoadingState message="Loading territory analytics..." />

  const analytics = data ?? {}
  const territories = analytics.territories ?? []
  const totalTerritories = analytics.total_territories ?? territories.length

  const topTerritory = territories.length > 0
    ? territories.reduce((a: any, b: any) => ((a.revenue ?? 0) > (b.revenue ?? 0) ? a : b))
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Territory Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Performance breakdown by sales territory</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
    </div>
  )
}
