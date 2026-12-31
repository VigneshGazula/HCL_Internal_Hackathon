import { useRef, useState, type MouseEvent } from 'react'
import { Wifi } from 'lucide-react'
import { ZenithMark } from './BrandLogo.tsx'

export type CreditCardVisualVariant = 'hero' | 'platinum' | 'gold' | 'visa'

interface CreditCardVisualProps {
  variant: CreditCardVisualVariant
  maskedNumber?: string
  cardholderLabel?: string
  tierLabel?: string
  expiryLabel?: string
  compact?: boolean
  interactive?: boolean
  flipped?: boolean
  className?: string
}

interface CardStyleConfig {
  surface: string
  backSurface: string
  accentBar: string
  border: string
  textPrimary: string
  textMuted: string
  embossClass: string
  dividerColor: string
  logoColor: string
  logoAccent: string
  logoHighlight: string
  chipColor: string
  chipBorder: string
  chipLine: string
  badgeBg: string
  badgeText: string
  guillocheColor: string
  waveColor: string
  waveOpacity: string
  sheenGradient: string
  dropShadow: string
}

/*
 * Bespoke high-contrast metallic finishes tuned to pop off #0F1B2D.
 * Hero and Visa intentionally share the flagship Bank Zenith cobalt-navy identity.
 */
const HERO_VISA_STYLE: CardStyleConfig = {
  surface: 'bg-gradient-to-br from-[#2B4263] via-[#16263F] to-[#09111D]',
  backSurface: 'bg-gradient-to-br from-[#1C2F4D] via-[#0F1B2D] to-[#070E18]',
  accentBar: 'bg-gradient-to-r from-[#FF7D2E] via-[#E8631A] to-[#FF9B5C]',
  border: 'border-white/35',
  textPrimary: 'text-white',
  textMuted: 'text-white/75',
  embossClass: 'bz-embossed',
  dividerColor: 'rgba(255,255,255,0.34)',
  logoColor: '#FFFFFF',
  logoAccent: '#E8631A',
  logoHighlight: '#FF9B5C',
  chipColor: 'from-[#FDE68A] via-[#D9A73E] to-[#8F6514]',
  chipBorder: 'border-[#5C3F08]/55',
  chipLine: 'bg-[#4E3507]/35',
  badgeBg: 'border-white/20 bg-white/10',
  badgeText: 'text-white/85',
  guillocheColor: 'rgba(255, 138, 66, 0.28)',
  waveColor: '#E8631A',
  waveOpacity: '0.16',
  sheenGradient:
    'linear-gradient(125deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 26%, transparent 48%, rgba(232,99,26,0.10) 78%, transparent 100%)',
  dropShadow:
    '0 30px 60px -14px rgba(0,0,0,0.82), 0 0 42px -12px rgba(232,99,26,0.42), inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(0,0,0,0.55)',
}

const VARIANT_STYLES: Record<CreditCardVisualVariant, CardStyleConfig> = {
  hero: HERO_VISA_STYLE,
  visa: HERO_VISA_STYLE,

  /* Card 1 — Luminous Brushed Platinum with razor-sharp obsidian navy emblem */
  platinum: {
    surface: 'bg-gradient-to-br from-[#F7F9FC] via-[#D3DAE4] to-[#8E9AAE]',
    backSurface: 'bg-gradient-to-br from-[#E2E7EF] via-[#B4BECB] to-[#748195]',
    accentBar: 'bg-gradient-to-r from-[#0F1B2D] via-[#E8631A] to-[#0F1B2D]',
    border: 'border-white/90',
    textPrimary: 'text-[#0F1B2D]',
    textMuted: 'text-[#31415A]',
    embossClass: '',
    dividerColor: 'rgba(15,27,45,0.34)',
    logoColor: '#0F1B2D',
    logoAccent: '#D9530E',
    logoHighlight: '#F07124',
    chipColor: 'from-[#FFFFFF] via-[#D0D7E2] to-[#8592A6]',
    chipBorder: 'border-[#0F1B2D]/35',
    chipLine: 'bg-[#0F1B2D]/28',
    badgeBg: 'border-[#0F1B2D]/20 bg-[#0F1B2D]/[0.08]',
    badgeText: 'text-[#0F1B2D]',
    guillocheColor: 'rgba(15, 27, 45, 0.16)',
    waveColor: '#0F1B2D',
    waveOpacity: '0.09',
    sheenGradient:
      'linear-gradient(125deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.16) 28%, transparent 50%, rgba(15,27,45,0.08) 76%, rgba(255,255,255,0.22) 100%)',
    dropShadow:
      '0 28px 56px -16px rgba(0,0,0,0.72), 0 0 34px -14px rgba(255,255,255,0.34), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(15,27,45,0.32)',
  },

  /* Card 2 — Burnished Champagne Gold with deep navy-espresso mark & burnt-orange swoosh */
  gold: {
    surface: 'bg-gradient-to-br from-[#FBF0CC] via-[#E0B150] to-[#9E6E19]',
    backSurface: 'bg-gradient-to-br from-[#ECCB7A] via-[#C3902E] to-[#7D5512]',
    accentBar: 'bg-gradient-to-r from-[#0F1B2D] via-[#B8430A] to-[#0F1B2D]',
    border: 'border-[#FFF4D1]/90',
    textPrimary: 'text-[#141A24]',
    textMuted: 'text-[#3A2D12]',
    embossClass: '',
    dividerColor: 'rgba(15,27,45,0.36)',
    logoColor: '#0F1B2D',
    logoAccent: '#B53B06',
    logoHighlight: '#D9530E',
    chipColor: 'from-[#FFF9E3] via-[#E5BA5A] to-[#966A15]',
    chipBorder: 'border-[#4D3408]/45',
    chipLine: 'bg-[#3F2A06]/30',
    badgeBg: 'border-[#141A24]/22 bg-[#141A24]/[0.09]',
    badgeText: 'text-[#141A24]',
    guillocheColor: 'rgba(15, 27, 45, 0.16)',
    waveColor: '#3B2806',
    waveOpacity: '0.10',
    sheenGradient:
      'linear-gradient(125deg, rgba(255,251,235,0.62) 0%, rgba(255,244,204,0.16) 28%, transparent 50%, rgba(59,40,6,0.12) 78%, rgba(255,242,190,0.2) 100%)',
    dropShadow:
      '0 28px 56px -16px rgba(0,0,0,0.75), 0 0 36px -14px rgba(232,181,72,0.38), inset 0 1px 0 rgba(255,250,228,0.95), inset 0 -1px 0 rgba(30,20,4,0.36)',
  },
}

const CARD_BADGE_LABELS: Record<CreditCardVisualVariant, string> = {
  hero: 'INFINITE',
  platinum: 'METAL',
  gold: 'SIGNATURE',
  visa: 'CLASSIC',
}

export function CreditCardVisual({
  variant,
  maskedNumber = '4532  ••••  ••••  4829',
  cardholderLabel = 'ZENITH MEMBER',
  tierLabel,
  expiryLabel = '09/29',
  compact = false,
  interactive = false,
  flipped = false,
  className = '',
}: CreditCardVisualProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    tx: 0,
    ty: 0,
    active: false,
  })

  const styles = VARIANT_STYLES[variant]
  const resolvedTier =
    tierLabel ??
    (variant === 'hero'
      ? 'ZENITH'
      : variant === 'platinum'
        ? 'PLATINUM'
        : variant === 'gold'
          ? 'GOLD'
          : 'VISA')

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactive || flipped || !cardRef.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const rect = cardRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const maxTilt = compact ? 7 : 9

    setTilt({
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
      gx: px * 100,
      gy: py * 100,
      tx: (px - 0.5) * 6,
      ty: (py - 0.5) * 6,
      active: true,
    })
  }

  const handleMouseLeave = () => {
    if (!interactive) return
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, tx: 0, ty: 0, active: false })
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`bz-flip-scene w-full select-none ${className}`}
    >
      <div
        className="bz-flip-inner"
        data-flipped={flipped}
        style={
          interactive && !flipped
            ? {
                transform: tilt.active
                  ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
                  : 'rotateX(0deg) rotateY(0deg)',
                transition: tilt.active
                  ? 'transform 90ms ease-out'
                  : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
      >
        {/* FRONT FACE */}
        <div
          style={{ boxShadow: styles.dropShadow }}
          className={`bz-flip-face bz-brushed-metal relative aspect-[1.586/1] w-full overflow-hidden rounded-[18px] border ${styles.surface} ${styles.border} ${
            compact ? 'p-4 sm:p-[18px]' : 'p-5 sm:p-6'
          }`}
        >
          {/* Ambient diagonal specular metallic band */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: styles.sheenGradient }}
            aria-hidden="true"
          />

          {/* Interactive pointer glare */}
          {interactive && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: tilt.active ? 1 : 0,
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.44) 0%, rgba(255,255,255,0.08) 28%, transparent 58%)`,
                mixBlendMode: 'overlay',
              }}
              aria-hidden="true"
            />
          )}

          {/* Precision guilloché security waves */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 400 252"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <circle cx="362" cy="40" r="106" fill="none" stroke={styles.guillocheColor} strokeWidth="1" />
            <circle cx="362" cy="40" r="138" fill="none" stroke={styles.guillocheColor} strokeWidth="1.2" />
            <circle cx="362" cy="40" r="170" fill="none" stroke={styles.guillocheColor} strokeWidth="0.9" />
            <circle cx="362" cy="40" r="202" fill="none" stroke={styles.guillocheColor} strokeWidth="0.6" strokeDasharray="3 5" />
            <path
              d="M-20 218 Q 168 122 420 214 L 420 266 L -20 266 Z"
              fill={styles.waveColor}
              fillOpacity={styles.waveOpacity}
            />
            <path
              d="M-20 226 Q 168 134 420 222"
              fill="none"
              stroke={styles.guillocheColor}
              strokeWidth="0.9"
            />
          </svg>

          {/* Thin machined top accent edge */}
          <div className={`absolute top-0 left-0 h-[3px] w-full ${styles.accentBar}`} aria-hidden="true" />

          {/* Card foreground content with subtle parallax shift */}
          <div
            className="relative flex h-full flex-col justify-between"
            style={{
              transform: tilt.active
                ? `translate(${tilt.tx}px, ${tilt.ty}px)`
                : 'translate(0,0)',
              transition: tilt.active ? 'transform 110ms ease-out' : 'transform 460ms ease',
            }}
          >
            {/* Header row: Crisp Bank Zenith mark + divider + wordmark | Tier pill & contactless */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <ZenithMark
                  color={styles.logoColor}
                  accentColor={styles.logoAccent}
                  accentHighlight={styles.logoHighlight}
                  height={compact ? 25 : 30}
                />
                <span
                  className="h-5 w-px shrink-0"
                  style={{ backgroundColor: styles.dividerColor }}
                  aria-hidden="true"
                />
                <div className="font-wordmark flex flex-col leading-none">
                  <span
                    className={`font-bold tracking-[0.26em] uppercase ${styles.textMuted} ${
                      compact ? 'text-[6.5px]' : 'text-[7.5px]'
                    }`}
                  >
                    BANK
                  </span>
                  <span
                    className={`${styles.embossClass} mt-0.5 font-extrabold tracking-[0.05em] uppercase ${styles.textPrimary} ${
                      compact ? 'text-[11px]' : 'text-[13px]'
                    }`}
                  >
                    ZENITH
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5">
                <span
                  className={`rounded-full border px-2 py-0.5 font-wordmark text-[7.5px] font-bold tracking-[0.14em] uppercase ${styles.badgeBg} ${styles.badgeText}`}
                >
                  {CARD_BADGE_LABELS[variant]}
                </span>
                <Wifi
                  className={`${styles.textMuted} rotate-90 ${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'}`}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Middle row: Sculpted EMV chip + masked embossed card number */}
            <div className="my-auto pt-1">
              <div
                className={`relative ${
                  compact ? 'h-[25px] w-[36px] rounded-[5px]' : 'h-[31px] w-[44px] rounded-[6px]'
                } border ${styles.chipBorder} bg-gradient-to-br ${styles.chipColor} shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_2px_5px_rgba(0,0,0,0.28)]`}
                aria-hidden="true"
              >
                <span className={`absolute top-[33%] left-0 h-px w-full ${styles.chipLine}`} />
                <span className={`absolute top-[66%] left-0 h-px w-full ${styles.chipLine}`} />
                <span className={`absolute top-0 left-[32%] h-full w-px ${styles.chipLine}`} />
                <span className={`absolute top-0 left-[68%] h-full w-px ${styles.chipLine}`} />
                <span className={`absolute inset-x-[33%] inset-y-[30%] rounded-[2px] border ${styles.chipBorder}`} />
              </div>

              <p
                className={`${styles.embossClass} tabular-nums font-bold tracking-[0.14em] ${styles.textPrimary} ${
                  compact ? 'mt-2.5 text-[12.5px] sm:text-[13.5px]' : 'mt-3 text-[16px] sm:text-[18.5px]'
                }`}
              >
                {maskedNumber}
              </p>
            </div>

            {/* Footer row: Cardholder + Valid Thru + Tier mark */}
            <div className="flex items-end justify-between gap-2">
              <div className="flex items-end gap-4 sm:gap-5">
                <div>
                  <p
                    className={`font-semibold tracking-[0.12em] uppercase ${styles.textMuted} ${
                      compact ? 'text-[6.5px]' : 'text-[7.5px]'
                    }`}
                  >
                    Card Holder
                  </p>
                  <p
                    className={`${styles.embossClass} mt-0.5 font-bold tracking-[0.07em] ${styles.textPrimary} ${
                      compact ? 'text-[9.5px]' : 'text-[11px] sm:text-[12px]'
                    }`}
                  >
                    {cardholderLabel}
                  </p>
                </div>

                <div>
                  <p
                    className={`font-semibold tracking-[0.12em] uppercase ${styles.textMuted} ${
                      compact ? 'text-[6.5px]' : 'text-[7.5px]'
                    }`}
                  >
                    Valid Thru
                  </p>
                  <p
                    className={`${styles.embossClass} tabular-nums mt-0.5 font-bold tracking-[0.08em] ${styles.textPrimary} ${
                      compact ? 'text-[9.5px]' : 'text-[11px] sm:text-[12px]'
                    }`}
                  >
                    {expiryLabel}
                  </p>
                </div>
              </div>

              <p
                className={`font-wordmark ${styles.embossClass} font-extrabold tracking-[0.1em] uppercase ${styles.textPrimary} ${
                  compact ? 'text-[11px]' : 'text-[13.5px] sm:text-[15px]'
                }`}
              >
                {resolvedTier}
              </p>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          style={{ boxShadow: styles.dropShadow }}
          className={`bz-flip-face bz-flip-back bz-brushed-metal flex aspect-[1.586/1] w-full flex-col overflow-hidden rounded-[18px] border ${styles.backSurface} ${styles.border}`}
          aria-hidden={!flipped}
        >
          <div className={`h-[3px] w-full shrink-0 ${styles.accentBar}`} aria-hidden="true" />
          {/* Magnetic stripe */}
          <div className="mt-4 h-9 w-full bg-gradient-to-b from-[#171C24] via-[#090C11] to-[#11161F]" />

          {/* Signature strip + CVV */}
          <div className="mt-4 flex items-center gap-3 px-5">
            <div
              className="h-7 flex-1 rounded-[3px] border border-black/15"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, #F8FAFC, #F8FAFC 6px, #E7ECF2 6px, #E7ECF2 12px)',
              }}
            />
            <div className="rounded-[3px] border border-black/15 bg-white px-2.5 py-1 text-center font-mono text-xs font-bold tracking-[0.15em] text-[#0F1B2D]">
              •••
            </div>
          </div>

          <div className={`mt-auto flex items-end justify-between gap-3 px-5 pb-4 text-[9px] leading-relaxed ${styles.textMuted}`}>
            <div>
              <p className={`font-wordmark font-bold tracking-[0.08em] uppercase ${styles.textPrimary}`}>
                Bank Zenith Demo Card · {resolvedTier}
              </p>
              <p className="mt-0.5 max-w-[240px]">
                Activate online via first-time PIN setup using your issued card
                number and identity document ID.
              </p>
            </div>
            <ZenithMark
              color={styles.logoColor}
              accentColor={styles.logoAccent}
              accentHighlight={styles.logoHighlight}
              height={24}
              className="opacity-85"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
