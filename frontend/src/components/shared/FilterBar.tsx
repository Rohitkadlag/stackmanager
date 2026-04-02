import { useState, useCallback } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FilterOption {
  value: string
  label: string
}

interface FilterDef {
  key: string
  label: string
  type: 'search' | 'select' | 'date'
  options?: FilterOption[]
}

interface FilterBarProps {
  filters: FilterDef[]
  onChange: (values: Record<string, string>) => void
  className?: string
}

export default function FilterBar({ filters, onChange, className }: FilterBarProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((f) => [f.key, '']))
  )

  const update = useCallback(
    (key: string, value: string) => {
      const next = { ...values, [key]: value }
      setValues(next)
      onChange(next)
    },
    [values, onChange]
  )

  const clearAll = useCallback(() => {
    const cleared = Object.fromEntries(filters.map((f) => [f.key, '']))
    setValues(cleared)
    onChange(cleared)
  }, [filters, onChange])

  const hasValues = Object.values(values).some((v) => v !== '')

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3',
        className
      )}
    >
      {filters.map((filter) => {
        if (filter.type === 'search') {
          return (
            <div key={filter.key} className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={filter.label}
                value={values[filter.key] ?? ''}
                onChange={(e) => update(filter.key, e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )
        }

        if (filter.type === 'select') {
          return (
            <select
              key={filter.key}
              value={values[filter.key] ?? ''}
              onChange={(e) => update(filter.key, e.target.value)}
              className="min-w-[160px] rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">{filter.label}</option>
              {filter.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )
        }

        if (filter.type === 'date') {
          return (
            <div key={filter.key} className="flex items-center gap-2">
              <label className="text-sm text-gray-500">{filter.label}</label>
              <input
                type="date"
                value={values[filter.key] ?? ''}
                onChange={(e) => update(filter.key, e.target.value)}
                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )
        }

        return null
      })}

      {hasValues && (
        <button
          onClick={clearAll}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="h-3.5 w-3.5" />
          Clear all
        </button>
      )}
    </div>
  )
}
