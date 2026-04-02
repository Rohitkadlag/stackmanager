import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Target,
  ShieldCheck,
  Map,
  Package,
  DollarSign,
  Percent,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Gem,
  MapPin,
  TrendingUp,
  ChevronDown,
  Shield,
  Trophy,
} from 'lucide-react'

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    title: 'Sales',
    items: [
      { label: 'Lead Pool', path: '/leads/pool', icon: <Target size={20} /> },
      { label: 'Pipeline', path: '/leads/pipeline', icon: <TrendingUp size={20} /> },
    ],
  },
  {
    title: 'Team',
    items: [
      { label: 'Hunters', path: '/hunters', icon: <Users size={20} /> },
    ],
  },
  {
    title: 'Orders',
    items: [
      { label: 'Approval Queue', path: '/approvals', icon: <ShieldCheck size={20} /> },
    ],
  },
  {
    title: 'Territories',
    items: [
      { label: 'Territories', path: '/territories', icon: <Map size={20} /> },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { label: 'Products', path: '/catalog', icon: <Package size={20} /> },
      { label: 'Pricing', path: '/pricing', icon: <DollarSign size={20} /> },
      { label: 'Discounts', path: '/pricing/discounts', icon: <Percent size={20} /> },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { label: 'Products', path: '/analytics/products', icon: <BarChart3 size={20} /> },
      { label: 'Territories', path: '/analytics/territories', icon: <MapPin size={20} /> },
      { label: 'Hunters', path: '/analytics/hunters', icon: <Trophy size={20} /> },
    ],
  },
  {
    title: 'Alerts & Logs',
    items: [
      { label: 'Alert Center', path: '/alerts', icon: <Bell size={20} /> },
      { label: 'Audit Logs', path: '/audit-logs', icon: <Shield size={20} /> },
    ],
  },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation()
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    () => {
      const initial: Record<string, boolean> = {}
      navGroups.forEach((g) => {
        initial[g.title] = true
      })
      return initial
    },
  )

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  const toggleGroup = (title: string) => {
    setExpandedGroups((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-slate-700/50 px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-600">
            <Gem size={18} className="text-white" />
          </div>
          {!collapsed && (
            <span className="whitespace-nowrap text-lg font-bold tracking-tight text-white">
              StackLogix
            </span>
          )}
        </Link>
        <button
          onClick={onToggle}
          className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white ${
            collapsed ? 'ml-auto' : ''
          }`}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-4 scrollbar-thin scrollbar-thumb-slate-700">
        <div className="space-y-1">
          {navGroups.map((group) => (
            <div key={group.title} className="mb-2">
              {/* Group header */}
              {!collapsed && (
                <button
                  onClick={() => toggleGroup(group.title)}
                  className="mb-1 flex w-full items-center justify-between rounded px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 transition-colors hover:text-slate-300"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${
                      expandedGroups[group.title] ? '' : '-rotate-90'
                    }`}
                  />
                </button>
              )}

              {/* Group items */}
              {(collapsed || expandedGroups[group.title]) &&
                group.items.map((item) => {
                  const active = isActive(item.path)
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                        active
                          ? 'bg-indigo-600/20 text-indigo-400'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      } ${collapsed ? 'justify-center' : ''}`}
                    >
                      {/* Active indicator */}
                      {active && (
                        <div className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-indigo-500" />
                      )}

                      <span
                        className={`flex-shrink-0 transition-colors ${
                          active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      >
                        {item.icon}
                      </span>

                      {!collapsed && <span className="truncate">{item.label}</span>}

                      {/* Collapsed tooltip */}
                      {collapsed && (
                        <div className="pointer-events-none absolute left-full ml-2 hidden whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg ring-1 ring-slate-700 group-hover:block">
                          {item.label}
                        </div>
                      )}
                    </Link>
                  )
                })}
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom section */}
      <div className="border-t border-slate-700/50 p-3">
        {!collapsed && (
          <div className="rounded-lg bg-slate-800/50 px-3 py-2.5 text-center">
            <p className="text-xs text-slate-500">Jewelry Sales Manager</p>
          </div>
        )}
      </div>
    </aside>
  )
}
