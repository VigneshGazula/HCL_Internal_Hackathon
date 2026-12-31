import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  CreditCard,
  FilePlus2,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { authApi, getApiBaseUrl } from '../api/auth.ts'
import { useAuth } from '../context/AuthContext.tsx'
import { BrandLogo } from './BrandLogo.tsx'
import { useToast } from './ToastContext.tsx'

const PORTAL_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Cards', to: '/cards', icon: CreditCard },
  { label: 'Apply', to: '/apply', icon: FilePlus2 },
  { label: 'PIN setup', to: '/activate-pin', icon: KeyRound },
  { label: 'Audit log', to: '/audit-log', icon: History },
]

export function PortalLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isDemoMode, logout } = useAuth()
  const { showToast } = useToast()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [apiUp, setApiUp] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await authApi.health()
        if (!cancelled) setApiUp(res.status === 'UP')
      } catch {
        if (!cancelled) setApiUp(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const handleLogout = async () => {
    setMobileOpen(false)
    await logout()
    showToast(isDemoMode ? 'Exited demo mode.' : 'Logged out.', 'info')
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1B2D] text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1422]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="shrink-0 focus:outline-none">
              <BrandLogo variant="dark" size="sm" />
            </Link>

            <nav className="hidden items-center gap-6 lg:flex" aria-label="Portal">
              {PORTAL_NAV.map((item) => {
                const isActive = location.pathname === item.to
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    data-active={isActive}
                    className={`bz-nav-link gap-1.5 text-[12px] tracking-[0.06em] uppercase transition-colors ${
                      isActive
                        ? 'font-bold text-white'
                        : 'font-medium text-white/55 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <span
              className="hidden items-center gap-1.5 text-[11px] tracking-[0.04em] text-white/55 md:inline-flex"
              title={`Backend: ${getApiBaseUrl()}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiUp === true
                    ? 'bg-white'
                    : apiUp === false
                      ? 'bg-[#E8631A]'
                      : 'bg-white/30'
                }`}
              />
              {isDemoMode ? 'Demo preview' : apiUp ? 'API live' : 'API offline'}
            </span>

            {user && (
              <span className="tabular-nums hidden text-xs font-bold tracking-[0.04em] text-[#E8631A] sm:inline">
                {user.userId}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A] lg:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {isDemoMode ? 'Exit' : 'Log out'}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#0B1422] px-4 py-3 lg:hidden">
            <nav className="divide-y divide-white/10" aria-label="Mobile Portal">
              {PORTAL_NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 py-3 text-sm ${
                    location.pathname === item.to
                      ? 'font-semibold text-[#E8631A]'
                      : 'font-medium text-white/85'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 py-3 text-left text-sm font-medium text-white/65"
              >
                <LogOut className="h-4 w-4" />
                {isDemoMode ? 'Exit demo mode' : 'Log out'}
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-white/10 bg-[#0B1422] px-4 py-4 text-center text-[11px] text-white/45">
        Bank Zenith is a fictional banking application developed for educational
        and hackathon demonstration purposes.
      </footer>
    </div>
  )
}
