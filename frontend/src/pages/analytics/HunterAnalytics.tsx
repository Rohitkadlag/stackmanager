import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line,
} from 'recharts'
import { Trophy, TrendingUp, Clock, Target, Users, ArrowRight } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, cn } from '@/lib/utils'

const PERIOD_OPTIONS = [
  { label: '7 Days', value: 7 },
  { label: '30 Days', value: 30 },
  { label: '90 Days', value: 90 },
  { label: '180 Days', value: 180 },
]

export default function HunterAnalytics() {
  const [period, setPeriod] = useState(30)

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'hunters', period],
    queryFn: () => analyticsApi.hunters({ period_days: period }),
  })

  if (isLoading) return <LoadingState message="Loading hunter analytics..." />

  const hunters: any[] = data?.hunters ?? []
  const topByRevenue = [...hunters].sort((a, b) => b.revenue - a.revenue).slice(0, 10)
  const topByConversion = [...hunters].sort((a, b) => b.conversion_rate - a.conversion_rate).slice(0, 10)
  const underperforming = hunters.filter((h) => h.stale_leads > 2 || h.conversion_rate < 20)

  const teamKpis = [
    { label: 'Total Hunters', value: hunters.length, icon: Users, color: 'bg-indigo-100 text-indigo-600' },
    { label: 'Total Leads Won', value: hunters.reduce((s, h) => s + (h.won ?? 0), 0), icon: Trophy, color: 'bg-emerald-100 text-emerald-600' },
    { label: 'Total Revenue', value: formatCurrency(hunters.reduce((s, h) => s + (h.revenue ?? 0), 0)), icon: TrendingUp, color: 'bg-teal-100 text-teal-600' },
    { label: 'Avg Conversion', value: `${(hunters.reduce((s, h) => s + (h.conversion_rate ?? 0), 0) / Math.max(hunters.length, 1)).toFixed(1)}%`, icon: Target, color: 'bg-amber-100 text-amber-600' },
    { label: 'Avg Response', value: (() => { const avg = hunters.reduce((s, h) => s + (h.avg_response_hours ?? 0), 0) / Math.max(hunters.length, 1); return avg ? `${avg.toFixed(1)}h` : 'N/A' })(), icon: Clock, color: 'bg-purple-100 text-purple-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hunter Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Team performance ranking and comparison</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPeriod(opt.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                period === opt.value ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {teamKpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg mb-2', kpi.color)}>
              <kpi.icon className="h-4 w-4" />
            </div>
            <p className="text-xs text-gray-500">{kpi.label}</p>
            <p className="text-lg font-bold text-gray-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue by Hunter */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Revenue by Hunter (Top 10)</h3>
          {topByRevenue.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-400">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topByRevenue} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip formatter={(v: any) => formatCurrency(v)} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={16} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Conversion Rate Comparison */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Conversion Rate by Hunter</h3>
          {topByConversion.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-400">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topByConversion} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} unit="%" domain={[0, 100]} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Bar dataKey="conversion_rate" fill="#10b981" radius={[0, 4, 4, 0]} barSize={16} name="Conversion %" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Hunter Ranking Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">Hunter Ranking — Last {period} Days</h3>
          <span className="text-xs text-gray-500">{hunters.length} hunters</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600 w-8">#</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Hunter</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Assigned</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Won</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Lost</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Conversion</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Revenue</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Avg Response</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-600">Stale</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {[...hunters].sort((a, b) => b.revenue - a.revenue).map((h, i) => (
                <tr
                  key={h.hunter_id}
                  className={cn(
                    'border-b border-gray-100 hover:bg-gray-50/60',
                    h.stale_leads > 2 && 'bg-amber-50/20',
                    h.conversion_rate < 15 && h.total_leads > 2 && 'bg-red-50/20'
                  )}
                >
                  <td className="px-4 py-3 text-xs font-bold text-gray-400">#{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                        {(h.name || 'H')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{h.name}</p>
                        {h.territory_name && <p className="text-xs text-gray-400">{h.territory_name}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-700">{h.total_leads ?? 0}</td>
                  <td className="px-4 py-3 text-center text-emerald-700 font-medium">{h.won ?? 0}</td>
                  <td className="px-4 py-3 text-center text-red-600">{h.lost ?? 0}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn(
                      'font-medium',
                      (h.conversion_rate ?? 0) >= 30 ? 'text-emerald-700' :
                      (h.conversion_rate ?? 0) >= 15 ? 'text-amber-700' : 'text-red-600'
                    )}>
                      {(h.conversion_rate ?? 0).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(h.revenue ?? 0)}</td>
                  <td className="px-4 py-3 text-center text-xs text-gray-500">
                    {h.avg_response_hours ? `${h.avg_response_hours.toFixed(1)}h` : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {(h.stale_leads ?? 0) > 0 ? (
                      <span className="text-xs font-medium text-amber-600">{h.stale_leads}</span>
                    ) : (
                      <span className="text-xs text-gray-400">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/hunters/${h.hunter_id}`} className="text-indigo-500 hover:text-indigo-700">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {hunters.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-400">No hunter data available for this period</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Underperforming Hunters */}
      {underperforming.length > 0 && (
        <div className="card p-5 border-amber-200 bg-amber-50/30">
          <h3 className="text-sm font-semibold text-amber-800 mb-3">Needs Attention ({underperforming.length})</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {underperforming.map((h) => (
              <Link
                key={h.hunter_id}
                to={`/hunters/${h.hunter_id}`}
                className="flex items-center justify-between rounded-lg bg-white border border-amber-200 px-4 py-3 hover:shadow-sm transition-shadow"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{h.name}</p>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
                    {h.stale_leads > 2 && <span className="text-amber-600">{h.stale_leads} stale</span>}
                    {h.conversion_rate < 20 && <span className="text-red-600">{h.conversion_rate.toFixed(0)}% conv.</span>}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
