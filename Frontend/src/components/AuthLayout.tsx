import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import authVisual from '../assets/banking-auth-visual.jpg'
import { BrandLogo } from './BrandLogo.tsx'
import { CreditCardVisual } from './CreditCardVisual.tsx'

interface AuthLayoutProps {
  title: string
  subtitle: string
  panelHeading: string
  panelDescription: string
  children: ReactNode
}

export function AuthLayout({
  title,
  subtitle,
  panelHeading,
  panelDescription,
  children,
}: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0F1B2D] text-white lg:grid lg:grid-cols-12">
      {/* Subtle ambient glow behind the form column */}
      <div
        className="animate-glow-roam pointer-events-none fixed top-[-10%] left-[-10%] h-[420px] w-[520px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(232,99,26,0.22) 0%, rgba(15,27,45,0) 70%)',
        }}
        aria-hidden="true"
      />

      {/* Left form column */}
      <div className="relative z-10 flex flex-1 flex-col lg:col-span-7">
        <header className="flex h-14 items-center justify-between border-b border-white/10 bg-[#0B1422]/60 px-5 backdrop-blur-md sm:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <Link
            to="/"
            className="bz-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[11.5px] tracking-[0.04em] uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </header>

        <main className="animate-fade-up mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-4 sm:px-8">
          <div className="bz-glass relative overflow-hidden rounded-2xl p-5 sm:p-6">
            {/* Tactile orange top rim */}
            <div
              className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] bg-gradient-to-r from-[#FF7D2E] via-[#E8631A] to-transparent"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between border-b border-white/12 pb-2 text-[10px] font-semibold tracking-[0.22em] text-white/50 uppercase">
              <span>Bank Zenith · Account Access</span>
              <span aria-hidden="true">+</span>
            </div>

            <h1 className="font-wordmark mt-3 text-[clamp(1.45rem,2.8vw,1.9rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-white uppercase">
              {title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/65 sm:text-[13px]">
              {subtitle}
            </p>

            <div className="mt-4">{children}</div>
          </div>
        </main>

        <footer className="border-t border-white/10 px-5 py-2.5 text-center text-[10.5px] text-white/45">
          Bank Zenith is a fictional banking application developed for
          educational and hackathon demonstration purposes.
        </footer>
      </div>

      {/* Right atmospheric showcase panel with flagship floating card */}
      <aside className="relative hidden overflow-hidden border-l border-white/10 bg-[#0B1422] lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <img
          src={authVisual}
          alt="Modern Bank Zenith workspace desk"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-28"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0F1B2D]/78 to-[#0B1422]/72"
          aria-hidden="true"
        />
        <div
          className="animate-glow-pulse pointer-events-none absolute top-[28%] left-[8%] h-[380px] w-[380px] rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(232,99,26,0.42) 0%, rgba(15,27,45,0) 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between border-b border-white/12 px-8 py-4 text-[10px] font-semibold tracking-[0.2em] text-white/55 uppercase">
          <span>Banking Beyond Boundaries</span>
          <span className="font-light text-white/40" aria-hidden="true">
            +
          </span>
        </div>

        {/* Centered floating flagship Bank Zenith card */}
        <div className="relative flex flex-1 flex-col items-center justify-center px-8 py-4">
          <div className="animate-levitate w-full max-w-[295px]">
            <CreditCardVisual
              variant="hero"
              maskedNumber="4532  ••••  ••••  4829"
              cardholderLabel="NEW ZENITH MEMBER"
              tierLabel="ZENITH"
              compact
              interactive
            />
          </div>
          <div className="mt-5 flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.08em] text-white/70 uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E8631A]" aria-hidden="true" />
            <span>Email OTP · BZXXXXXX ID · Audited PIN</span>
          </div>
        </div>

        <div className="relative border-t border-white/12 px-8 py-6 text-white">
          <h2 className="font-wordmark text-xl leading-tight font-extrabold tracking-[-0.03em] text-white uppercase">
            {panelHeading}
          </h2>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-white/65">
            {panelDescription}
          </p>
          <div className="mt-4 flex items-center gap-3 text-[10.5px] font-bold tracking-[0.12em] uppercase">
            <span className="text-[#C6CDD8]">Platinum 40K</span>
            <span className="text-white/25">·</span>
            <span className="text-[#FCE8AC]">Gold 20K</span>
            <span className="text-white/25">·</span>
            <span className="text-[#FF9B5C]">Visa 10K</span>
          </div>
        </div>
      </aside>
    </div>
  )
}
