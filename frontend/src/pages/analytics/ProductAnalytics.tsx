import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Package, TrendingUp, Layers } from 'lucide-react'
import { analyticsApi } from '@/api/endpoints/analytics'
import LoadingState from '@/components/shared/LoadingState'
import { formatCurrency } from '@/lib/utils'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899']

export default function ProductAnalytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'products'],
    queryFn: analyticsApi.products,
  })

  if (isLoading) return <LoadingState message="Loading product analytics..." />

  const analytics = data ?? {}
  const topProducts = analytics.top_products ?? []
  const categoryRevenue = analytics.category_revenue ?? []
  const productPerformance = analytics.product_performance ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Product Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Product performance and revenue breakdown</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
    </div>
  )
}
