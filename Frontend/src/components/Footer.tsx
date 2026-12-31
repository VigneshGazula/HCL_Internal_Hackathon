import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, X } from 'lucide-react'
import { NAV_LINKS } from '../data/landingData.ts'
import { ZenithMark } from './BrandLogo.tsx'

type LegalDoc = 'privacy' | 'terms' | null

export function Footer() {
  const [legalModal, setLegalModal] = useState<LegalDoc>(null)

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="relative overflow-hidden bg-[#0B1422] pt-10 pb-8 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Thin 5-link horizontal anchor strip + scroll-top button (like reference footer) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
          <nav
            className="flex flex-wrap items-center gap-x-7 gap-y-2 text-xs font-medium tracking-[0.06em] text-white/65 uppercase"
            aria-label="Footer navigation"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="bz-nav-link hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <Link to="/login" className="bz-nav-link hover:text-white">
              Log in
            </Link>
            <Link to="/signup" className="bz-nav-link text-[#E8631A]">
              Apply
            </Link>
          </nav>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-[#E8631A] hover:bg-[#E8631A] hover:text-white"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>

        {/* Oversized flagship Sora wordmark with Zenith emblem */}
        <div className="my-10 flex items-center gap-4 overflow-hidden select-none sm:my-14 sm:gap-8">
          <ZenithMark
            color="#FFFFFF"
            height={112}
            className="h-14 w-auto shrink-0 sm:h-24 lg:h-32"
          />
          <div className="h-12 w-px shrink-0 bg-white/25 sm:h-20 lg:h-28" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-wordmark text-[clamp(0.9rem,2.2vw,1.9rem)] leading-none font-bold tracking-[0.3em] text-white/85 uppercase">
              BANK
            </p>
            <p className="font-wordmark mt-1 text-[clamp(2.5rem,10vw,8.2rem)] leading-[0.86] font-extrabold tracking-[0.03em] text-white uppercase">
              ZENITH
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-white/50 sm:flex-row sm:items-center">
          <p>
            Bank Zenith is a fictional banking application developed for
            educational and hackathon demonstration purposes. It is not
            affiliated with any actual financial institution.
          </p>
          <div className="flex shrink-0 items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="transition-colors hover:text-white"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="transition-colors hover:text-white"
            >
              Terms
            </button>
          </div>
        </div>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="relative w-full max-w-md rounded-xl border border-white/15 bg-[#0F1B2D] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="absolute top-4 right-4 rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close legal notice"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-white">
              {legalModal === 'privacy'
                ? 'Privacy Policy'
                : 'Terms and Conditions'}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-white/65">
              Bank Zenith is a fictional banking application developed for
              educational and hackathon demonstration purposes. No real banking
              services or financial transactions are performed.
            </p>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="mt-5 w-full rounded-md bg-[#E8631A] py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  )
}
