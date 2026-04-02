import { TrendingUp, TrendingDown } from 'lucide-react'

export interface KpiItem {
  label: string
  value: string | number
  change?: number
  icon?: React.ReactNode
  color?: string
}

interface KpiStripProps {
  items: KpiItem[]
}

export default function KpiStrip({ items }: KpiStripProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, idx) => {
        const isPositive = item.change !== undefined && item.change >= 0
        const isNegative = item.change !== undefined && item.change < 0

        return (
          <div
            key={idx}
            className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md"
          >
            {/* Subtle gradient accent on hover */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-indigo-500 to-violet-500 opacity-0 transition-opacity group-hover:opacity-100" />

            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-500">{item.label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-800">
                  {item.value}
                </p>

                {item.change !== undefined && (
                  <div className="mt-2 flex items-center gap-1">
                    {isPositive && (
                      <TrendingUp size={14} className="text-emerald-500" />
                    )}
                    {isNegative && (
                      <TrendingDown size={14} className="text-red-500" />
                    )}
                    <span
                      className={`text-xs font-semibold ${
                        isPositive
                          ? 'text-emerald-600'
                          : isNegative
                            ? 'text-red-600'
                            : 'text-slate-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {item.change.toFixed(1)}%
                    </span>
                    <span className="text-xs text-slate-400">vs last period</span>
                  </div>
                )}
              </div>

              {item.icon && (
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100">
                  {item.icon}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
