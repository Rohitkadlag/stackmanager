import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Gem, Eye, EyeOff, Loader2 } from 'lucide-react'
import { authApi } from '@/api/endpoints/auth'
import { useAuthStore } from '@/store/auth-store'

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@jewels.com', slug: 'demo-large' },
  { label: 'Manager', email: 'manager1@jewels.com', slug: 'demo-large' },
  { label: 'Hunter', email: 'hunter1@jewels.com', slug: 'demo-large' },
]

export default function Login() {
  const navigate = useNavigate()
  const { isAuthenticated, login } = useAuthStore()

  const [tenantSlug, setTenantSlug] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const fillDemo = (acct: typeof DEMO_ACCOUNTS[number]) => {
    setTenantSlug(acct.slug)
    setEmail(acct.email)
    setPassword('demo123')
    setError('')
  }

  // Redirect if already authenticated
  if (isAuthenticated) {
    navigate('/', { replace: true })
    return null
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!tenantSlug.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.')
      return
    }

    setLoading(true)
    try {
      const tokens = await authApi.login(email, password, tenantSlug)
      login(tokens.user, tokens.access_token, tokens.refresh_token)
      navigate('/', { replace: true })
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        'Login failed. Please check your credentials.'
      setError(typeof msg === 'string' ? msg : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left: Brand Panel */}
      <div className="relative hidden w-1/2 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800" />
        {/* Subtle pattern overlay */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 25%, white 1px, transparent 1px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-12 text-white">
          <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 shadow-lg backdrop-blur-sm">
            <Gem size={40} className="text-white" />
          </div>
          <h1 className="mb-3 text-4xl font-extrabold tracking-tight">
            StackLogix
          </h1>
          <p className="mb-6 text-lg font-medium text-indigo-200">
            Jewelry Sales Management
          </p>
          <p className="max-w-sm text-center text-sm leading-relaxed text-indigo-200/80">
            Streamline your sales pipeline, manage hunters, track orders, and
            drive revenue growth with a unified platform built for the jewelry
            industry.
          </p>

          {/* Decorative stats */}
          <div className="mt-12 grid grid-cols-3 gap-8">
            {[
              { label: 'Active Tenants', value: '120+' },
              { label: 'Leads Managed', value: '50K+' },
              { label: 'Revenue Tracked', value: '200Cr+' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="mt-1 text-xs text-indigo-300">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex w-full flex-col items-center justify-center bg-slate-50 px-6 py-12 lg:w-1/2">
        {/* Mobile brand header */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
            <Gem size={22} className="text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            StackLogix
          </span>
        </div>

        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white px-8 py-10 shadow-xl shadow-slate-200/50">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-slate-900">
                Welcome back
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Sign in to your account to continue
              </p>
            </div>

            {/* Demo quick-fill */}
            <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-indigo-500">
                Demo accounts · password: demo123
              </p>
              <div className="flex gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.label}
                    type="button"
                    onClick={() => fillDemo(acct)}
                    className="flex-1 rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
                  >
                    {acct.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Tenant Slug */}
              <div>
                <label
                  htmlFor="tenant"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Organization
                </label>
                <input
                  id="tenant"
                  type="text"
                  placeholder="your-org-slug"
                  value={tenantSlug}
                  onChange={(e) => setTenantSlug(e.target.value)}
                  autoComplete="organization"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    tabIndex={-1}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 size={18} className="animate-spin" />}
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Powered by StackLogix &middot; Jewelry Sales Management
          </p>
        </div>
      </div>
    </div>
  )
}
