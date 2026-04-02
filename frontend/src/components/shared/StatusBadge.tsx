import { cn, STAGE_COLORS, PRIORITY_COLORS, ORDER_STATUS_COLORS } from '@/lib/utils'

const BADGE_STYLES: Record<string, string> = {
  'badge-blue': 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'badge-green': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'badge-red': 'bg-red-50 text-red-700 ring-red-600/20',
  'badge-yellow': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'badge-purple': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  'badge-gray': 'bg-gray-50 text-gray-700 ring-gray-600/20',
}

const DEFAULT_STYLE = 'bg-gray-50 text-gray-700 ring-gray-600/20'

const ALL_COLORS: Record<string, string> = {
  ...STAGE_COLORS,
  ...PRIORITY_COLORS,
  ...ORDER_STATUS_COLORS,
}

interface StatusBadgeProps {
  status: string
  colorMap?: Record<string, string>
  className?: string
}

export default function StatusBadge({ status, colorMap, className }: StatusBadgeProps) {
  const map = colorMap ?? ALL_COLORS
  const badgeKey = map[status] ?? map[status.toLowerCase()]
  const style = badgeKey ? BADGE_STYLES[badgeKey] ?? DEFAULT_STYLE : DEFAULT_STYLE

  const label = status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        style,
        className
      )}
    >
      {label}
    </span>
  )
}
