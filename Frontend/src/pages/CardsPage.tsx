import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Eye,
  FileUp,
  FileWarning,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react'
import {
  ApiError,
  cardsApi,
  type BackendCardResponse,
  type BackendCardType,
  type CardProductResponse,
} from '../api/auth.ts'
import { Card360Modal } from '../components/Card360Modal.tsx'
import {
  CreditCardVisual,
  type CreditCardVisualVariant,
} from '../components/CreditCardVisual.tsx'
import { PortalLayout } from '../components/PortalLayout.tsx'
import { useToast } from '../components/ToastContext.tsx'
import { useAuth } from '../context/AuthContext.tsx'
import { useBanking } from '../context/BankingContext.tsx'

const FALLBACK_PRODUCTS: CardProductResponse[] = [
  {
    id: 'prod-platinum',
    cardType: 'PLATINUM',
    displayName: 'Zenith Platinum',
    requiredScore: 400,
    creditLimit: 25000,
    currency: 'USD',
  },
  {
    id: 'prod-gold',
    cardType: 'GOLD',
    displayName: 'Zenith Gold',
    requiredScore: 300,
    creditLimit: 12000,
    currency: 'USD',
  },
  {
    id: 'prod-visa',
    cardType: 'VISA',
    displayName: 'Zenith Visa Classic',
    requiredScore: 200,
    creditLimit: 5000,
    currency: 'USD',
  },
]

const TIER_PERKS: Record<BackendCardType, string[]> = {
  PLATINUM: [
    'Unlimited global airport lounge access',
    '5x rewards on travel & fine dining',
    'Zero foreign transaction fees & 24/7 concierge',
  ],
  GOLD: [
    '4x rewards on dining & everyday shopping',
    'Complimentary purchase protection',
    'Travel delay & baggage insurance',
  ],
  VISA: [
    '2x cashback on all online & contactless spends',
    'Zero annual fee with instant digital issuance',
    'Real-time fraud monitoring & zero liability',
  ],
}

function toVisualVariant(cardType: BackendCardType): CreditCardVisualVariant {
  if (cardType === 'PLATINUM') return 'platinum'
  if (cardType === 'GOLD') return 'gold'
  return 'visa'
}

function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `$${amount.toLocaleString()} ${currency}`
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function CardsPage() {
  const { user, isDemoMode } = useAuth()
  const { applications, submitAdditionalDocuments } = useBanking()
  const { showToast } = useToast()

  const [cards, setCards] = useState<BackendCardResponse[]>([])
  const [products, setProducts] = useState<CardProductResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [viewedCard, setViewedCard] = useState<BackendCardResponse | null>(null)
  const [docInputs, setDocInputs] = useState<Record<string, string>>({})
  const touchStartX = useRef<number | null>(null)
  const pointerStartX = useRef<number | null>(null)

  const loadCardsData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true)
      else setLoading(true)
      setError(null)

      const localPortalCards: BackendCardResponse[] = applications
        .filter((app) => Boolean(app.card))
        .map((app) => {
          const c = app.card!
          return {
            id: `portal-${app.referenceId}`,
            applicationId: app.referenceId,
            cardType: c.cardType,
            maskedCardNumber: `4532  ••••  ••••  ${c.cardNumber.slice(-4)}`,
            lastFour: c.cardNumber.slice(-4),
            creditLimit: c.creditLimitUsd,
            currency: 'USD',
            status: c.pinChanged ? 'ACTIVE' : 'PENDING_ACTIVATION',
            issuedAt: c.issuedAt,
            activatedAt: c.pinChanged ? c.issuedAt : null,
            pinLocked: false,
          }
        })

      if (isDemoMode) {
        setCards(localPortalCards)
        setProducts(FALLBACK_PRODUCTS)
        setLoading(false)
        setRefreshing(false)
        return
      }

      try {
        const [myCards, catalog] = await Promise.all([
          cardsApi.getMyCards(),
          cardsApi.getCardProducts(),
        ])

        const merged = [...localPortalCards]
        for (const backendCard of myCards) {
          if (!merged.some((c) => c.lastFour === backendCard.lastFour)) {
            merged.push(backendCard)
          }
        }

        setCards(merged)
        setProducts(catalog.length > 0 ? catalog : FALLBACK_PRODUCTS)
      } catch (err) {
        if (localPortalCards.length > 0) {
          setCards(localPortalCards)
          setProducts(FALLBACK_PRODUCTS)
        }
        const message =
          err instanceof ApiError
            ? err.body.message
            : 'Unable to sync cards from server.'
        setError(message)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [applications, isDemoMode],
  )

  useEffect(() => {
    void loadCardsData(false)
  }, [loadCardsData])

  useEffect(() => {
    if (activeIndex >= cards.length && cards.length > 0) {
      setActiveIndex(0)
    }
  }, [activeIndex, cards.length])

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev <= 0 ? cards.length - 1 : prev - 1))
  }, [cards.length])

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev >= cards.length - 1 ? 0 : prev + 1))
  }, [cards.length])

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || cards.length <= 1) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
    const delta = endX - touchStartX.current
    touchStartX.current = null
    if (delta > 45) goPrev()
    else if (delta < -45) goNext()
  }

  const handlePointerDown = (x: number) => {
    pointerStartX.current = x
  }

  const handlePointerUp = (x: number) => {
    if (pointerStartX.current === null || cards.length <= 1) return
    const delta = x - pointerStartX.current
    pointerStartX.current = null
    if (delta > 55) goPrev()
    else if (delta < -55) goNext()
  }

  if (!user) return null

  const cardholderName = `${user.firstName} ${user.lastName}`.toUpperCase()
  const totalLimit = cards.reduce((sum, c) => sum + (c.creditLimit ?? 0), 0)
  const activeCount = cards.filter((c) => c.status === 'ACTIVE').length
  const pendingApplications = applications.filter(
    (app) => app.decision !== 'APPROVED',
  )

  return (
    <PortalLayout>
      <div className="space-y-10">
        {/* Luxury Vault Header */}
        <section className="relative overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#0B1422] via-[#101E33] to-[#080F1A] p-7 shadow-2xl sm:p-10">
          <div
            className="pointer-events-none absolute top-[-35%] right-[-6%] h-[360px] w-[520px] rounded-full blur-[120px]"
            style={{
              background:
                'radial-gradient(circle, rgba(232,99,26,0.34) 0%, rgba(11,20,34,0) 70%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-[-30%] left-[-5%] h-[260px] w-[360px] rounded-full blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(56,189,248,0.14) 0%, rgba(11,20,34,0) 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8631A]/35 bg-[#E8631A]/15 px-3 py-1 text-[10.5px] font-bold tracking-[0.16em] text-[#FFB380] uppercase">
                <Sparkles className="h-3 w-3" />
                Bank Zenith Card Vault
              </span>
              <h1 className="mt-3 text-[clamp(2rem,4.2vw,3rem)] leading-[0.95] font-extrabold tracking-[-0.03em] text-white uppercase">
                Your Credit Cards
              </h1>
              <p className="mt-2.5 max-w-xl text-sm text-white/65">
                Swipe through your issued Zenith cards, inspect credit limits and
                PIN activation status, or explore available tiers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void loadCardsData(true)}
                disabled={refreshing || loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#E8631A] hover:text-[#E8631A] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
                {refreshing ? 'Refreshing…' : 'Sync Cards'}
              </button>

              <Link
                to="/apply"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E8631A] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#E8631A]/25 transition-all hover:bg-[#C95212]"
              >
                Apply for New Card
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="relative mt-8 grid grid-cols-2 gap-4 border-t border-white/12 pt-6 sm:grid-cols-4">
            <div className="rounded-xl bg-white/[0.03] px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">
                Total Cards
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                {loading ? '—' : cards.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">
                Active Cards
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#34D399]">
                {loading ? '—' : activeCount}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">
                Total Credit Line
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                {loading ? '—' : formatMoney(totalLimit)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">
                Cardholder ID
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-[#E8631A]">
                {user.userId}
              </p>
            </div>
          </div>
        </section>

        {/* Error Banner */}
        {error && (
          <div
            className="flex items-start gap-3 rounded-xl border border-[#F97316]/30 bg-[#FEF3F2]/10 px-4 py-3.5 text-sm text-[#FCA5A5]"
            role="alert"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8631A]" />
            <span>{error}</span>
          </div>
        )}

        {/* Swipeable Owned Cards Deck */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/55 uppercase">
                Owned Cards ({cards.length})
              </h2>
              {cards.length > 1 && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-white/80">
                  Card {activeIndex + 1} of {cards.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 text-xs text-white/45 sm:inline-flex">
                <Wifi className="h-3.5 w-3.5 rotate-90 text-[#E8631A]" />
                {cards.length > 1
                  ? 'Swipe or drag card deck to switch'
                  : 'Hover over card for 3D tilt'}
              </span>
              {cards.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous card"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next card"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="h-72 animate-pulse rounded-3xl border border-white/10 bg-[#0B1422]/80 p-8" />
          ) : cards.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#0B1422]/70 px-6 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8631A]/15 text-[#E8631A] ring-1 ring-[#E8631A]/30">
                <CreditCard className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-xl font-bold text-white">
                No credit cards issued yet
              </h3>
              <p className="mt-2 max-w-md text-sm text-white/60">
                Apply for a Zenith card to receive an instant credit score
                assessment and unlock your personalized card here.
              </p>
              <Link
                to="/apply"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E8631A] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#E8631A]/25 transition-colors hover:bg-[#C95212]"
              >
                Start Application
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Swipe Container */}
              <div
                tabIndex={0}
                onKeyDown={(e) => {
                  if (cards.length <= 1) return
                  if (e.key === 'ArrowLeft') goPrev()
                  if (e.key === 'ArrowRight') goNext()
                }}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onMouseDown={(e) => handlePointerDown(e.clientX)}
                onMouseUp={(e) => handlePointerUp(e.clientX)}
                className="overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0D1829] via-[#122036] to-[#09111E] shadow-2xl select-none focus:ring-2 focus:ring-[#E8631A]/50 focus:outline-none"
              >
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{
                    transform: `translateX(-${activeIndex * 100}%)`,
                  }}
                >
                  {cards.map((card, idx) => {
                    const isActive = card.status === 'ACTIVE'
                    return (
                      <article
                        key={card.id}
                        className="relative w-full shrink-0 p-6 sm:p-8"
                      >
                        <div
                          className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full blur-[110px]"
                          style={{
                            background:
                              card.cardType === 'GOLD'
                                ? 'radial-gradient(circle, rgba(233,185,91,0.22) 0%, transparent 70%)'
                                : card.cardType === 'PLATINUM'
                                  ? 'radial-gradient(circle, rgba(203,213,225,0.2) 0%, transparent 70%)'
                                  : 'radial-gradient(circle, rgba(232,99,26,0.25) 0%, transparent 70%)',
                          }}
                          aria-hidden="true"
                        />

                        <div className="relative grid items-center gap-8 lg:grid-cols-12">
                          <div className="mx-auto w-full max-w-[400px] lg:col-span-5">
                            <CreditCardVisual
                              variant={toVisualVariant(card.cardType)}
                              maskedNumber={
                                card.maskedCardNumber ||
                                `4532  ••••  ••••  ${card.lastFour}`
                              }
                              cardholderLabel={cardholderName}
                              interactive
                            />
                          </div>

                          <div className="space-y-6 lg:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FFB380] uppercase">
                                  Card {idx + 1} of {cards.length}
                                </p>
                                <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
                                  Zenith {card.cardType}
                                </h3>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                                    isActive
                                      ? 'bg-[#0E7A4D]/25 text-[#34D399] ring-1 ring-[#34D399]/35'
                                      : 'bg-[#E8631A]/20 text-[#FFB380] ring-1 ring-[#E8631A]/40'
                                  }`}
                                >
                                  {isActive ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5" />
                                  )}
                                  {isActive
                                    ? 'Active & Ready'
                                    : 'Pending PIN Activation'}
                                </span>

                                {card.pinLocked && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-red-300 ring-1 ring-red-400/35">
                                    <Lock className="h-3 w-3" />
                                    PIN Locked
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-medium text-white/60">
                                  Available Credit Limit
                                </span>
                                <span className="tabular-nums text-xl font-extrabold text-white">
                                  {formatMoney(card.creditLimit, card.currency)}
                                </span>
                              </div>
                              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#E8631A] to-[#FFB380]"
                                  style={{ width: '100%' }}
                                />
                              </div>
                              <p className="mt-2 text-[11px] text-white/45">
                                100% available · Contactless & online payments
                                enabled
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5">
                                <p className="text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                  Card Number
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(
                                      card.lastFour,
                                    )
                                    showToast(
                                      `Copied ending digits ${card.lastFour}`,
                                      'info',
                                    )
                                  }}
                                  className="tabular-nums mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white hover:text-[#E8631A]"
                                >
                                  •••• {card.lastFour}
                                  <Copy className="h-3 w-3 opacity-60" />
                                </button>
                              </div>

                              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5">
                                <p className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                  <Calendar className="h-3 w-3" />
                                  Issued
                                </p>
                                <p className="mt-1 text-xs font-bold text-white">
                                  {formatDate(card.issuedAt)}
                                </p>
                              </div>

                              <div className="col-span-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 sm:col-span-1">
                                <p className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                  <ShieldCheck className="h-3 w-3" />
                                  Activated
                                </p>
                                <p className="mt-1 text-xs font-bold text-[#34D399]">
                                  {card.activatedAt
                                    ? formatDate(card.activatedAt)
                                    : 'Awaiting PIN'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                              <button
                                type="button"
                                onClick={() => setViewedCard(card)}
                                className="inline-flex items-center gap-2 rounded-xl border border-[#E8631A]/45 bg-[#E8631A]/15 px-4 py-2.5 text-xs font-semibold text-[#FFB380] transition-colors hover:bg-[#E8631A] hover:text-white"
                              >
                                <Eye className="h-4 w-4" />
                                View Card (360°)
                              </button>
                              <Link
                                to="/activate-pin"
                                className={
                                  !isActive
                                    ? 'inline-flex items-center gap-2 rounded-xl bg-[#E8631A] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#E8631A]/25 transition-colors hover:bg-[#C95212]'
                                    : 'inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A]'
                                }
                              >
                                <KeyRound className="h-4 w-4" />
                                {!isActive
                                  ? 'Set First-Time PIN'
                                  : 'Manage Card PIN'}
                              </Link>
                              <Link
                                to="/audit-log"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/65 hover:text-white"
                              >
                                View Card Activity
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>

              {/* Pagination Dots & Quick-Select Strip */}
              {cards.length > 1 && (
                <div className="flex flex-col items-center gap-4">
                  <div className="flex items-center gap-2">
                    {cards.map((card, idx) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`View card ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === activeIndex
                            ? 'w-7 bg-[#E8631A]'
                            : 'w-2 bg-white/25 hover:bg-white/45'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {cards.map((card, idx) => {
                      const selected = idx === activeIndex
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                            selected
                              ? 'border-[#E8631A] bg-[#E8631A]/12 text-white'
                              : 'border-white/10 bg-[#0B1422] text-white/70 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-extrabold uppercase">
                              Zenith {card.cardType}
                            </p>
                            <p className="tabular-nums mt-0.5 font-mono text-[11px] text-white/55">
                              •••• {card.lastFour}
                            </p>
                          </div>
                          <span className="tabular-nums text-xs font-bold text-[#FFB380]">
                            {formatMoney(card.creditLimit, card.currency)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Saved for Later · Additional Documents Required */}
        {pendingApplications.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-[#E8631A]" />
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-[#FFB380] uppercase">
                Saved for Later · Additional Documents Required (
                {pendingApplications.length})
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {pendingApplications.map((app) => {
                const fileVal = docInputs[app.referenceId] ?? ''
                return (
                  <div
                    key={app.referenceId}
                    className="rounded-2xl border border-[#E8631A]/35 bg-[#0B1422] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#FFB380]">
                        {app.referenceId}
                      </span>
                      <span className="rounded-full bg-[#E8631A]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#FFB380] uppercase">
                        Score {app.creditScore} · Docs Needed
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-white/70">
                      {app.scoreReason}. Upload an Income Proof or Bank
                      Statement to complete review and issue your card.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="e.g. bank_statement_dec.pdf"
                        value={fileVal}
                        onChange={(e) =>
                          setDocInputs((prev) => ({
                            ...prev,
                            [app.referenceId]: e.target.value,
                          }))
                        }
                        className="min-w-[180px] flex-1 rounded-lg border border-white/15 bg-[#0F1B2D] px-3 py-2 text-xs text-white outline-none placeholder:text-white/35 focus:border-[#E8631A]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!fileVal.trim()) {
                            showToast(
                              'Enter a document filename or reference first.',
                              'info',
                            )
                            return
                          }
                          submitAdditionalDocuments(app.referenceId, {
                            docType: 'Income Proof',
                            fileName: fileVal.trim(),
                            referenceNote: 'Uploaded from Later View',
                          })
                          showToast(
                            'Document verified! Your Zenith card has been issued.',
                            'success',
                          )
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8631A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C95212]"
                      >
                        <FileUp className="h-3.5 w-3.5" />
                        Upload &amp; Issue
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Available Card Tiers Catalog */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#E8631A]" />
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/55 uppercase">
                Available Zenith Card Tiers
              </h2>
            </div>
            <span className="text-xs text-white/45">
              Tier assigned automatically by credit score
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {products.map((product) => {
              const perks = TIER_PERKS[product.cardType] ?? []
              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/12 bg-gradient-to-b from-[#0D1829] to-[#09111E] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#E8631A]/40 hover:shadow-xl"
                >
                  <div>
                    <CreditCardVisual
                      variant={toVisualVariant(product.cardType)}
                      tierLabel={product.cardType}
                      cardholderLabel={product.displayName.toUpperCase()}
                      compact
                      interactive
                    />

                    <div className="mt-5 flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-white">
                        {product.displayName}
                      </h3>
                      <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white/85 uppercase">
                        {product.cardType}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                      <div>
                        <span className="block text-[10px] text-white/45 uppercase">
                          Credit Limit
                        </span>
                        <span className="tabular-nums font-extrabold text-white">
                          {formatMoney(product.creditLimit, product.currency)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-white/45 uppercase">
                          Min. Score
                        </span>
                        <span className="tabular-nums font-extrabold text-[#E8631A]">
                          {product.requiredScore}+
                        </span>
                      </div>
                    </div>

                    {perks.length > 0 && (
                      <ul className="mt-4 space-y-2 text-xs text-white/70">
                        {perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <Link
                    to="/apply"
                    className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#E8631A] hover:bg-[#E8631A] hover:text-white"
                  >
                    Apply for {product.cardType}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <Card360Modal
        open={viewedCard !== null}
        onClose={() => setViewedCard(null)}
        cardType={viewedCard?.cardType ?? 'VISA'}
        maskedNumber={
          viewedCard
            ? viewedCard.maskedCardNumber ||
              `4532  ••••  ••••  ${viewedCard.lastFour}`
            : ''
        }
        cardholderLabel={cardholderName}
        creditLimitText={
          viewedCard
            ? formatMoney(viewedCard.creditLimit, viewedCard.currency)
            : ''
        }
        statusLabel={
          viewedCard?.status === 'ACTIVE' ? 'Active' : 'Pending PIN'
        }
      />
    </PortalLayout>
  )
}
