import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LogOut, User, Settings, ChevronRight } from 'lucide-react'
import { useAuthStore } from '@/store/auth-store'
import NotificationBell from '@/components/notifications/NotificationBell'

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/leads/pool': 'Lead Pool',
  '/leads/pipeline': 'Pipeline',
  '/hunters': 'Sales Hunters',
  '/approvals': 'Approval Queue',
  '/territories': 'Territories',
  '/catalog': 'Products',
  '/pricing': 'Pricing',
  '/pricing/discounts': 'Discounts',
  '/analytics/products': 'Product Analytics',
  '/analytics/territories': 'Territory Analytics',
  '/alerts': 'Alerts',
}

const routeBreadcrumbs: Record<string, { label: string; path?: string }[]> = {
  '/': [{ label: 'Dashboard' }],
  '/leads/pool': [{ label: 'Sales' }, { label: 'Lead Pool' }],
  '/leads/pipeline': [{ label: 'Sales' }, { label: 'Pipeline' }],
  '/hunters': [{ label: 'Team' }, { label: 'Hunters' }],
  '/approvals': [{ label: 'Orders' }, { label: 'Approval Queue' }],
  '/territories': [{ label: 'Territories' }],
  '/catalog': [{ label: 'Catalog' }, { label: 'Products' }],
  '/pricing': [{ label: 'Catalog' }, { label: 'Pricing' }],
  '/pricing/discounts': [{ label: 'Catalog' }, { label: 'Pricing', path: '/pricing' }, { label: 'Discounts' }],
  '/analytics/products': [{ label: 'Analytics' }, { label: 'Products' }],
  '/analytics/territories': [{ label: 'Analytics' }, { label: 'Territories' }],
  '/alerts': [{ label: 'Alerts' }],
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const pageTitle = routeTitles[location.pathname] ?? 'StackLogix'
  const breadcrumbs = routeBreadcrumbs[location.pathname] ?? [{ label: pageTitle }]

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-6 backdrop-blur-sm">
      {/* Left: Breadcrumbs + Page title */}
      <div className="flex flex-col justify-center">
        {/* Breadcrumb trail */}
        <div className="flex items-center gap-1 text-xs text-slate-400">
          {breadcrumbs.map((crumb, idx) => (
            <span key={idx} className="flex items-center gap-1">
              {idx > 0 && <ChevronRight size={12} className="text-slate-300" />}
              {crumb.path ? (
                <button
                  onClick={() => navigate(crumb.path!)}
                  className="transition-colors hover:text-indigo-600"
                >
                  {crumb.label}
                </button>
              ) : (
                <span className={idx === breadcrumbs.length - 1 ? 'text-slate-600 font-medium' : ''}>
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </div>
        <h1 className="text-lg font-semibold text-slate-800">{pageTitle}</h1>
      </div>

      {/* Right: Notifications + User menu */}
      <div className="flex items-center gap-3">
        <NotificationBell />

        {/* User menu */}
        <div ref={menuRef} className="relative">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-slate-100"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-indigo-100"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white ring-2 ring-indigo-100">
                {user ? getInitials(user.full_name) : 'U'}
              </div>
            )}
            <div className="hidden text-left md:block">
              <p className="text-sm font-medium text-slate-700">
                {user?.full_name ?? 'User'}
              </p>
              <p className="text-xs capitalize text-slate-400">
                {user?.role?.replace(/_/g, ' ') ?? 'Member'}
              </p>
            </div>
          </button>

          {/* Dropdown */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 origin-top-right animate-in fade-in slide-in-from-top-1 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg ring-1 ring-black/5">
              <div className="border-b border-slate-100 px-4 py-2.5">
                <p className="text-sm font-medium text-slate-800">
                  {user?.full_name}
                </p>
                <p className="truncate text-xs text-slate-400">{user?.email}</p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/settings')
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-800"
                >
                  <Settings size={16} />
                  Settings
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/profile')
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-800"
                >
                  <User size={16} />
                  Profile
                </button>
              </div>

              <div className="border-t border-slate-100 py-1">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
