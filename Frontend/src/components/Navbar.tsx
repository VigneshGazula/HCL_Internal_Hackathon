import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.tsx'
import { NAV_LINKS } from '../data/landingData.ts'
import { BrandLogo } from './BrandLogo.tsx'
import { useToast } from './ToastContext.tsx'

export function Navbar() {
  const navigate = useNavigate()
  const { isAuthenticated, logout } = useAuth()
  const { showToast } = useToast()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [activeHref, setActiveHref] = useState('#home')

  const handleLogout = async () => {
    setMobileOpen(false)
    await logout()
    showToast('Logged out.', 'info')
    navigate('/', { replace: true })
  }

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY
      setScrolled(y > 16)

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(maxScroll > 0 ? Math.min(100, (y / maxScroll) * 100) : 0)

      const sections = NAV_LINKS.map((link) =>
        document.querySelector(link.href),
      ).filter((el): el is HTMLElement => el !== null)

      const marker = y + 120
      let current = '#home'
      for (const section of sections) {
        if (section.offsetTop <= marker) {
          current = `#${section.id}`
        }
      }
      setActiveHref(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleNavClick = (href: string) => {
    setActiveHref(href)
    setMobileOpen(false)
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#0F1B2D]/92 backdrop-blur-md'
          : 'border-b border-white/6 bg-[#0F1B2D]/70 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#home"
          onClick={() => handleNavClick('#home')}
          className="focus:outline-none"
          aria-label="Bank Zenith Home"
        >
          <BrandLogo variant="dark" size="sm" />
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const isActive = activeHref === item.href
            return (
              <a
                key={item.href}
                href={item.href}
                data-active={isActive}
                onClick={() => handleNavClick(item.href)}
                className={`bz-nav-link text-[12.5px] font-medium tracking-[0.04em] uppercase transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="bz-nav-link text-[12.5px] font-semibold tracking-[0.04em] text-white uppercase"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-white/25 px-4 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="bz-btn-secondary rounded-lg px-4 py-2 text-[12.5px] tracking-[0.02em]"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="bz-btn-material rounded-lg px-4.5 py-2 text-[12.5px] text-white"
              >
                Open account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-white/10 bg-[#0B1422] px-4 py-4 lg:hidden"
        >
          <nav className="divide-y divide-white/10" aria-label="Mobile">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                className="block py-3 text-sm font-medium text-white/85"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex gap-2.5">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-md bg-[#E8631A] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 rounded-md border border-white/25 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-md border border-white/25 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-md bg-[#E8631A] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Open account
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Scroll-progress hairline */}
      <div className="h-[1.5px] w-full bg-transparent" aria-hidden="true">
        <div
          className="h-full bg-[#E8631A] transition-[width] duration-75 ease-linear"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  )
}
