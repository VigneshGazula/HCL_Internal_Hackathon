import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, RotateCw, X } from 'lucide-react'
import { CREDIT_CARD_TIERS, type CreditCardTier } from '../data/landingData.ts'
import { useScrollReveal } from '../hooks/useScrollReveal.ts'
import { CreditCardVisual } from './CreditCardVisual.tsx'

export function CardShowcaseSection() {
  const [selectedCard, setSelectedCard] = useState<CreditCardTier | null>(null)
  const [isFlipped, setIsFlipped] = useState(false)
  const { ref, isVisible } = useScrollReveal<HTMLElement>()

  useEffect(() => {
    if (!selectedCard) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCard(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedCard])

  const openCard = (card: CreditCardTier) => {
    setIsFlipped(false)
    setSelectedCard(card)
  }

  return (
    <section
      id="credit-cards"
      ref={ref}
      className="relative overflow-hidden border-b border-white/10 bg-[#0F1B2D] py-20 text-white sm:py-24"
    >
      {/* Roaming ambient glow */}
      <div
        className="animate-glow-roam pointer-events-none absolute top-[18%] right-[-8%] h-[420px] w-[580px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(232,99,26,0.22) 0%, rgba(15,27,45,0) 70%)',
        }}
        aria-hidden="true"
      />

      <div
        className="scroll-reveal relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        data-visible={isVisible}
      >
        {/* Chapter header with hairline & + crosshair */}
        <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[11px] font-semibold tracking-[0.2em] text-white/55 uppercase">
          <span>01 — Card Portfolio</span>
          <span className="font-light text-white/40" aria-hidden="true">
            +
          </span>
        </div>

        {/* Giant opposing-convergence headline */}
        <div className="mt-8 grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="text-[clamp(2.4rem,6.4vw,5.2rem)] leading-[0.88] font-extrabold tracking-[-0.045em] text-white uppercase">
              <span className="converge-left block">Three Cards.</span>
              <span className="converge-right block text-white/90">
                One <span className="text-[#E8631A]">Rating.</span>
              </span>
            </h2>
          </div>
          <p className="text-xs leading-relaxed tracking-[0.04em] text-white/60 uppercase lg:col-span-4 lg:text-right">
            Final card tier and credit limit depend on evaluated score —
            applicants do not pick a card directly.
          </p>
        </div>

        {/* Interactive 3D tilt cards directly on dark canvas */}
        <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {CREDIT_CARD_TIERS.map((card) => (
            <article key={card.id} className="stagger-item flex flex-col">
              <CreditCardVisual
                variant={card.id}
                maskedNumber={card.maskedNumber}
                cardholderLabel={card.cardholderPlaceholder}
                tierLabel={card.networkLabel}
                compact
                interactive
              />

              <div className="mt-6 flex items-baseline justify-between gap-3">
                <h3 className="text-xl font-bold tracking-[-0.01em] text-white">
                  {card.displayLabel}
                </h3>
                <span className="tabular-nums text-xs font-semibold text-[#E8631A]">
                  Score {card.scoreCategory}
                </span>
              </div>

              <p className="mt-2 flex-1 text-sm leading-relaxed text-white/60">
                {card.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
                <div>
                  <p className="text-[11px] text-white/45 uppercase">
                    Illustrative limit
                  </p>
                  <p className="tabular-nums text-lg font-bold text-white">
                    {card.creditLimit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCard(card)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-[#E8631A]"
                >
                  Details
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Modal */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1422]/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-modal-title"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="bz-glass animate-panel-in relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl p-5 text-white sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedCard(null)}
              className="absolute top-4 right-4 rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close card details"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 id="card-modal-title" className="text-xl font-bold text-white">
              {selectedCard.displayLabel}
            </h3>
            <p className="mt-1 text-xs text-white/60">
              Illustrative limit {selectedCard.creditLimit} · Score{' '}
              {selectedCard.scoreCategory}
            </p>

            <div className="mt-5">
              <CreditCardVisual
                variant={selectedCard.id}
                maskedNumber={selectedCard.maskedNumber}
                cardholderLabel={selectedCard.cardholderPlaceholder}
                tierLabel={selectedCard.networkLabel}
                compact
                flipped={isFlipped}
              />
              <button
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white/80 transition-colors hover:border-[#E8631A] hover:text-white"
              >
                <RotateCw className="h-3.5 w-3.5 text-[#E8631A]" />
                {isFlipped ? 'Show front' : 'Flip to inspect back'}
              </button>
            </div>

            {/* Eligibility conditions from problem statement (salary & existing cards) */}
            <div className="mt-4 rounded-xl border border-white/15 bg-[#0B1422]/90 p-3.5">
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#FF9B5C] uppercase">
                Eligibility Conditions (Flow 2 Rules)
              </p>
              <dl className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                  <dt className="text-[10.5px] text-white/50">Annual Salary</dt>
                  <dd className="tabular-nums mt-0.5 font-bold text-white">
                    {selectedCard.salaryCondition}
                  </dd>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                  <dt className="text-[10.5px] text-white/50">Existing Cards</dt>
                  <dd className="mt-0.5 font-bold text-white">
                    {selectedCard.existingCardsCondition}
                  </dd>
                </div>
              </dl>
              <p className="mt-2.5 text-[11px] leading-relaxed text-white/55">
                {selectedCard.conditionNote}
              </p>
            </div>

            <ul className="mt-3 divide-y divide-white/10">
              {selectedCard.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 py-2.5 text-sm text-white/85"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#E8631A]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex gap-3">
              <Link
                to="/signup"
                onClick={() => setSelectedCard(null)}
                className="bz-btn-material flex-1 rounded-lg py-2.5 text-center text-sm font-semibold text-white"
              >
                Start application
              </Link>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
