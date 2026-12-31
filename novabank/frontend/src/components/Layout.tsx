import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { novaBankApi } from '../lib/api';

export const Layout: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('novabank-theme');
    return saved === 'dark';
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('novabank-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    novaBankApi
      .getUnreadNotificationCount()
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-navy-900/10 text-navy-900 dark:bg-gold-500/15 dark:text-gold-400'
        : 'text-slate-600 hover:bg-slate-200/70 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-slate-200/70 bg-white/75 shadow-sm backdrop-blur-xl dark:border-slate-800/80 dark:bg-navy-950/75'
            : 'border-b border-transparent bg-offwhite/90 backdrop-blur-sm dark:bg-navy-950/90'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-indigo-800 text-gold-400 shadow-soft">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-navy-900 dark:text-white">
                Nova<span className="text-gold-600 dark:text-gold-400">Bank</span>
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-500 sm:block">
                Cards &amp; Credit
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 md:flex">
            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard/applications" className={navLinkClass}>
                  Applications
                </NavLink>
                <NavLink to="/dashboard/cards" className={navLinkClass}>
                  My Cards
                </NavLink>
                <NavLink to="/apply" className={navLinkClass}>
                  Apply
                </NavLink>
                <NavLink to="/dashboard/support" className={navLinkClass}>
                  Support
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navLinkClass}>
                    Admin
                  </NavLink>
                )}
                <Link
                  to="/dashboard/notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/dashboard/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-navy-800"
                >
                  <User className="h-3.5 w-3.5" />
                  {user?.firstName}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <a href="/#cards" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800">
                  Cards
                </a>
                <a href="/#how-it-works" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800">
                  How It Works
                </a>
                <a href="/#faq" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800">
                  FAQ
                </a>
                <a href="/#contact" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800">
                  Contact
                </a>
                <NavLink to="/login" className={navLinkClass}>
                  Login
                </NavLink>
                <Link
                  to="/signup"
                  className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy-800 dark:bg-gold-500 dark:text-navy-950"
                >
                  Sign up
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-4 w-4 text-gold-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-4 w-4 text-gold-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-navy-950 md:hidden">
            <div className="flex flex-col gap-1.5">
              {isAuthenticated ? (
                <>
                  <NavLink to="/dashboard/applications" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Applications
                  </NavLink>
                  <NavLink to="/dashboard/cards" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    My Cards
                  </NavLink>
                  <NavLink to="/apply" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Apply for Card
                  </NavLink>
                  <NavLink to="/dashboard/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Profile &amp; Security
                  </NavLink>
                  <NavLink to="/dashboard/notifications" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </NavLink>
                  <NavLink to="/dashboard/support" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Support &amp; FAQ
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                      Admin Panel
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 rounded-lg bg-slate-100 px-3 py-2 text-left text-sm font-semibold text-rose-600 dark:bg-navy-800 dark:text-rose-400"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <a href="/#cards" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    Cards
                  </a>
                  <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    How It Works
                  </a>
                  <a href="/#faq" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    FAQ
                  </a>
                  <a href="/#contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    Contact
                  </a>
                  <NavLink to="/login" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Login
                  </NavLink>
                  <NavLink to="/signup" onClick={() => setMobileOpen(false)} className="rounded-xl bg-navy-900 px-3 py-2 text-center text-sm font-semibold text-white dark:bg-gold-500 dark:text-navy-950">
                    Sign up
                  </NavLink>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className={isLanding ? 'w-full flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10'}>
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-10 text-sm text-slate-600 dark:border-slate-800 dark:bg-navy-950 dark:text-slate-400">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-4 sm:px-6">
          <div>
            <span className="text-base font-extrabold text-navy-900 dark:text-white">
              Nova<span className="text-gold-600 dark:text-gold-400">Bank</span>
            </span>
            <p className="mt-2 text-xs leading-relaxed">
              Modern event-driven credit card platform. All data, cards, transactions, and payments are simulated.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">Cards</h4>
            <ul className="mt-2 space-y-1 text-xs">
              <li><a href="/#cards" className="hover:underline">NovaBank VISA</a></li>
              <li><a href="/#cards" className="hover:underline">NovaBank GOLD</a></li>
              <li><a href="/#cards" className="hover:underline">NovaBank PLATINUM</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">Platform</h4>
            <ul className="mt-2 space-y-1 text-xs">
              <li><Link to="/status" className="hover:underline">Track Application</Link></li>
              <li><Link to="/login" className="hover:underline">Customer Login</Link></li>
              <li><Link to="/signup" className="hover:underline">Open an Account</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">Security &amp; Support</h4>
            <ul className="mt-2 space-y-1 text-xs">
              <li>AES-256-GCM + RS256 JWT</li>
              <li>support@novabank.local</li>
              <li>24/7 Simulated Card Care</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-slate-200/70 px-4 pt-4 text-center text-xs dark:border-slate-800 sm:px-6">
          NovaBank Demo Environment — All data, cards, and credit decisions are fictional.
        </div>
      </footer>
    </div>
  );
};
