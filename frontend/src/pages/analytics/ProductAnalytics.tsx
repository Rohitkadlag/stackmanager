import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Package, TrendingUp, Layers, DollarSign, AlertTriangle } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency, cn } from '@/lib/utils'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899']
const PERIODS = [
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
  { label: '180d', value: 180 },
  { label: '1y', value: 365 },
]

export default function ProductAnalytics() {
  const [periodDays, setPeriodDays] = useState(90)

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'products', periodDays],
    queryFn: () => analyticsApi.products({ period_days: periodDays }),
  })

  if (isLoading) return <LoadingState message="Loading product analytics..." />

  const analytics = data ?? {}
  const topProducts = analytics.top_products ?? []
  const categoryRevenue = analytics.category_revenue ?? []
  const productPerformance = analytics.product_performance ?? []
  const slowMovers: any[] = analytics.slow_movers ?? []

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Product performance and revenue breakdown</p>
        </div>
        {/* Period filter */}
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
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
            <Package className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Products</p>
            <p className="text-xl font-bold text-gray-900">{analytics.total_products ?? 0}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Active Products</p>
            <p className="text-xl font-bold text-emerald-700">{analytics.active_products ?? 0}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
            <Layers className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Top Category</p>
            <p className="text-xl font-bold text-gray-900 truncate">
              {categoryRevenue[0]?.name ?? '-'}
            </p>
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
        {/* Top Products Chart */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Top Selling Products</h2>
          {topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => formatCurrency(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-400">No data available</p>
          )}
        </div>

        {/* Category Revenue Pie */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Revenue by Category</h2>
          {categoryRevenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryRevenue}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="revenue"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryRevenue.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-400">No data available</p>
          )}
        </div>
      </div>

      {/* Performance Table */}
      {productPerformance.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase text-gray-500 mb-4">Product Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Product</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Units Sold</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Revenue</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Avg Discount %</th>
                </tr>
              </thead>
              <tbody>
                {productPerformance.map((p: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5 font-medium text-gray-900">{p.name}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{p.units_sold}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{formatCurrency(p.revenue)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{(p.avg_discount_pct ?? 0).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slow Movers */}
      {slowMovers.length > 0 && (
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 mb-4">
            <AlertTriangle className="h-4 w-4 text-amber-500" /> Slow Movers (No sales in {periodDays}d)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Product</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Design Code</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-gray-600">Category</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-gray-600">Days Since Last Sale</th>
                </tr>
              </thead>
              <tbody>
                {slowMovers.map((p: any, i: number) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-amber-50/40">
                    <td className="px-4 py-2.5 font-medium text-gray-900">{p.product_name ?? p.name}</td>
                    <td className="px-4 py-2.5 text-gray-500 font-mono text-xs">{p.design_code ?? '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600">{p.category_name ?? '—'}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', (p.days_since_last_sale ?? 999) > 90 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}>
                        {p.days_since_last_sale != null ? `${p.days_since_last_sale}d` : 'Never'}
                      </span>
                    </td>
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
