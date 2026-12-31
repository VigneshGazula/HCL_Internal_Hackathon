import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { formatCardNumber, maskSensitiveValue } from '../api/auth.ts'
import { CreditCardVisual } from '../components/CreditCardVisual.tsx'
import { PortalLayout } from '../components/PortalLayout.tsx'
import { useToast } from '../components/ToastContext.tsx'
import { useAuth } from '../context/AuthContext.tsx'
import { useBanking } from '../context/BankingContext.tsx'

export function DashboardPage() {
  const { user, isDemoMode, refreshUser } = useAuth()
  const { application, auditLog, resetWorkflow } = useBanking()
  const { showToast } = useToast()

  const [showCardNumber, setShowCardNumber] = useState(false)
  const [showDefaultPin, setShowDefaultPin] = useState(false)
  const [refreshingProfile, setRefreshingProfile] = useState(false)

  if (!user) return null

  const card = application?.card ?? null
  const score = application?.creditScore ?? 0
  const scorePct = Math.min(100, (score / 500) * 100)

  const milestones = [
    { label: 'Applied', done: Boolean(application) },
    { label: 'Rated', done: Boolean(application) },
    {
      label:
        application?.decision === 'ADDITIONAL_DOCS_REQUIRED'
          ? 'Docs requested'
          : 'Issued',
      done: Boolean(application),
    },
    { label: 'PIN set', done: Boolean(card?.pinChanged) },
  ]

  const handleRefreshProfile = async () => {
    setRefreshingProfile(true)
    await refreshUser()
    setRefreshingProfile(false)
    showToast(isDemoMode ? 'Demo profile active.' : 'Profile synced.', 'info')
  }

  return (
    <PortalLayout>
      <div className="space-y-8">
        {/* Welcome Header */}
        <section className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0B1422] p-7 sm:p-9">
          <div
            className="animate-glow-pulse pointer-events-none absolute top-[-30%] right-[-5%] h-[320px] w-[460px] rounded-full blur-[100px]"
            style={{
              background:
                'radial-gradient(circle, rgba(232,99,26,0.34) 0%, rgba(11,20,34,0) 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[10.5px] font-semibold tracking-[0.2em] text-white/50 uppercase">
                {isDemoMode ? 'Demo Preview · ' : ''}User ID {user.userId}
              </p>
              <h1 className="animate-converge-left mt-2 text-[clamp(2rem,4.6vw,3.2rem)] leading-[0.92] font-extrabold tracking-[-0.04em] text-white uppercase">
                Hello, <span className="text-[#E8631A]">{user.firstName}.</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {application && (
                <button
                  type="button"
                  onClick={() => {
                    resetWorkflow()
                    showToast('Demo state cleared.', 'info')
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset demo
                </button>
              )}
              {!application ? (
                <Link
                  to="/apply"
                  className="inline-flex items-center gap-2 rounded-md bg-[#E8631A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
                >
                  Apply for a card
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : card && !card.pinChanged ? (
                <Link
                  to="/activate-pin"
                  className="inline-flex items-center gap-2 rounded-md bg-[#E8631A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
                >
                  <KeyRound className="h-4 w-4" />
                  Set first-time PIN
                </Link>
              ) : (
                <Link
                  to="/apply"
                  className="rounded-md border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:border-[#E8631A] hover:text-[#E8631A]"
                >
                  New application
                </Link>
              )}
            </div>
          </div>

          <div className="relative mt-8 grid grid-cols-2 gap-4 border-t border-white/12 pt-5 sm:grid-cols-4">
            {milestones.map((m, idx) => (
              <div key={m.label}>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      m.done ? 'bg-[#E8631A]' : 'bg-white/20'
                    }`}
                  />
                  <span className="tabular-nums text-[10.5px] font-medium text-white/45">
                    0{idx + 1}
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs font-bold tracking-[0.06em] uppercase ${
                    m.done ? 'text-white' : 'text-white/40'
                  }`}
                >
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Primary Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/50 uppercase">
              {card ? `Zenith ${card.cardType}` : 'Credit Card'}
            </h2>

            {card ? (
              <div className="mt-3 grid items-start gap-6 rounded-xl border border-white/12 bg-[#0B1422] p-6 sm:grid-cols-2">
                <CreditCardVisual
                  variant={
                    card.cardType === 'PLATINUM'
                      ? 'platinum'
                      : card.cardType === 'GOLD'
                        ? 'gold'
                        : 'visa'
                  }
                  maskedNumber={
                    showCardNumber
                      ? formatCardNumber(card.cardNumber)
                      : `4532  ••••  ••••  ${card.cardNumber.slice(-4)}`
                  }
                  cardholderLabel={`${application?.submission.firstName ?? user.firstName} ${application?.submission.lastName ?? user.lastName}`.toUpperCase()}
                  tierLabel={card.cardType}
                  compact
                  interactive
                />

                <div className="divide-y divide-white/10 text-xs">
                  <div className="flex items-baseline justify-between pb-3">
                    <span className="text-white/55">Status</span>
                    <span className={`font-semibold ${card.pinChanged ? 'text-white' : 'text-[#E8631A]'}`}>
                      {card.pinChanged ? 'Active' : 'PIN setup pending'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between py-3">
                    <span className="text-white/55">Limit</span>
                    <span className="tabular-nums text-sm font-bold text-white">
                      {card.creditLimitUsd.toLocaleString('en-US')} USD
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-white/55">Number</span>
                    <div className="flex items-center gap-1">
                      <code className="tabular-nums font-semibold text-white">
                        {showCardNumber
                          ? formatCardNumber(card.cardNumber)
                          : `•••• ${card.cardNumber.slice(-4)}`}
                      </code>
                      <button
                        type="button"
                        onClick={() => setShowCardNumber((p) => !p)}
                        className="p-1 text-white/55 hover:text-white"
                        aria-label="Toggle card number"
                      >
                        {showCardNumber ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(card.cardNumber).catch(() => {})
                          showToast('Card number copied.', 'success')
                        }}
                        className="p-1 text-white/55 hover:text-white"
                        aria-label="Copy card number"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {!card.pinChanged && (
                    <div className="flex items-center justify-between py-3">
                      <span className="text-white/55">Default PIN</span>
                      <div className="flex items-center gap-1">
                        <code className="tabular-nums font-bold text-[#E8631A]">
                          {showDefaultPin ? card.defaultPin : '••••'}
                        </code>
                        <button
                          type="button"
                          onClick={() => setShowDefaultPin((p) => !p)}
                          className="p-1 text-white/55 hover:text-white"
                          aria-label="Toggle default PIN"
                        >
                          {showDefaultPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="pt-3.5">
                    <Link
                      to="/activate-pin"
                      className="inline-flex w-full items-center justify-center rounded-md bg-[#E8631A] py-2 font-semibold text-white hover:bg-[#C95212]"
                    >
                      {card.pinChanged ? 'Change PIN' : 'Activate & set PIN'}
                    </Link>
                  </div>
                </div>
              </div>
            ) : application?.decision === 'ADDITIONAL_DOCS_REQUIRED' ? (
              <div className="mt-3 rounded-xl border border-[#E8631A]/40 bg-[#0B1422] p-6">
                <p className="text-sm font-bold text-[#E8631A]">
                  Saved for Later · Additional Documents Required
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-white/65">
                  Application <strong className="text-white">{application.referenceId}</strong>{' '}
                  evaluated to score <strong className="text-white">{application.creditScore}</strong>.
                  Upload supporting documents to complete verification and issue your card.
                </p>
                <Link
                  to="/cards"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#E8631A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C95212]"
                >
                  Upload Documents in Card Vault
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-white/12 bg-[#0B1422] p-7">
                <p className="text-sm font-semibold text-white">
                  No active application
                </p>
                <p className="mt-1 text-sm text-white/60">
                  Submit your application details to calculate your score and
                  issue your virtual card.
                </p>
                <Link
                  to="/apply"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#E8631A] hover:underline"
                >
                  Start application
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/50 uppercase">
              Credit Rating
            </h2>
            <div className="mt-3 rounded-xl border border-white/12 bg-[#0B1422] p-6">
              <div className="flex items-baseline justify-between">
                <p className="tabular-nums text-[46px] leading-none font-extrabold tracking-[-0.04em] text-white">
                  {application ? score : '—'}
                </p>
                <span className="text-xs font-medium text-white/50">
                  out of 500
                </span>
              </div>
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-[#E8631A] transition-all duration-700"
                  style={{ width: `${scorePct}%` }}
                />
              </div>
              <div className="tabular-nums mt-2 flex justify-between text-[11px] text-white/45">
                <span>50</span>
                <span>150</span>
                <span>300</span>
                <span>500</span>
              </div>
              <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/60">
                {application
                  ? application.scoreReason
                  : 'Calculated automatically when you submit Flow 1.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Ledger */}
        <div className="grid gap-8 border-t border-white/12 pt-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/50 uppercase">
                Profile
              </h2>
              <button
                type="button"
                onClick={handleRefreshProfile}
                disabled={refreshingProfile}
                className="inline-flex items-center gap-1 text-xs font-medium text-white/55 hover:text-white"
              >
                <RefreshCw
                  className={`h-3 w-3 ${refreshingProfile ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>
            <dl className="mt-3 divide-y divide-white/10 border-t border-b border-white/10 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-white/55">Email</dt>
                <dd className="font-semibold text-white">{user.email}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-white/55">Mobile</dt>
                <dd className="tabular-nums font-semibold text-white">
                  {maskSensitiveValue(user.mobileNumber, 4)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-white/55">Account</dt>
                <dd className="tabular-nums font-semibold text-white">
                  {maskSensitiveValue(user.accountNumber, 4)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-white/55">Address</dt>
                <dd className="truncate font-semibold text-white">{user.address}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-bold tracking-[0.18em] text-white/50 uppercase">
                Recent Activity
              </h2>
              <Link
                to="/audit-log"
                className="text-xs font-semibold text-[#E8631A] hover:underline"
              >
                View audit log
              </Link>
            </div>
            {auditLog.length === 0 ? (
              <p className="mt-3 border-t border-white/10 pt-4 text-xs text-white/55">
                No events recorded yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-white/10 border-t border-b border-white/10 text-xs">
                {auditLog.slice(0, 4).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-baseline justify-between gap-4 py-2.5"
                  >
                    <span className="font-semibold text-white">{entry.event}</span>
                    <span className="tabular-nums shrink-0 text-white/50">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  )
}
