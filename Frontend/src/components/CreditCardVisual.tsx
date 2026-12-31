import { useRef, useState, type MouseEvent } from 'react'
import { Wifi } from 'lucide-react'

export type CreditCardVisualVariant = 'hero' | 'platinum' | 'gold' | 'visa'

interface CreditCardVisualProps {
  variant: CreditCardVisualVariant
  maskedNumber?: string
  cardholderLabel?: string
  tierLabel?: string
  compact?: boolean
  interactive?: boolean
  flipped?: boolean
  className?: string
}

/* High-contrast physical metal / pearl card finishes designed to POP off #0F1B2D */
const VARIANT_STYLES: Record<
  CreditCardVisualVariant,
  {
    surface: string
    backSurface: string
    accentBar: string
    border: string
    textPrimary: string
    textMuted: string
    embossClass: string
    logoTileBg: string
    logoPeak: string
    chipColor: string
    glowColor: string
    stripeColor: string
    dropShadow: string
  }
> = {
  hero: {
    surface: 'bg-gradient-to-br from-[#2B4263] via-[#172842] to-[#0B1422]',
    backSurface: 'bg-gradient-to-br from-[#1C2F4D] via-[#0F1B2D] to-[#08101C]',
    accentBar: 'bg-gradient-to-r from-[#FF7D2E] via-[#E8631A] to-[#FF9B5C]',
    border: 'border-white/45',
    textPrimary: 'text-white',
    textMuted: 'text-white/80',
    embossClass: 'bz-embossed',
    logoTileBg: 'rgba(255,255,255,0.16)',
    logoPeak: '#FFFFFF',
    chipColor: 'from-[#FDE68A] via-[#D9A73E] to-[#916714]',
    glowColor: '#E8631A',
    stripeColor: 'rgba(255, 138, 66, 0.34)',
    dropShadow:
      '0 30px 60px -14px rgba(0,0,0,0.8), 0 0 42px -12px rgba(232,99,26,0.45), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.5)',
  },
  platinum: {
    /* Luminous brushed silver-platinum pops dramatically against dark navy */
    surface: 'bg-gradient-to-br from-[#F4F6F9] via-[#C6CDD8] to-[#7D899B]',
    backSurface: 'bg-gradient-to-br from-[#DCE1E8] via-[#A9B3C2] to-[#687487]',
    accentBar: 'bg-gradient-to-r from-[#0F1B2D] via-[#273B59] to-[#0F1B2D]',
    border: 'border-white/85',
    textPrimary: 'text-[#0F1B2D]',
    textMuted: 'text-[#283850]',
    embossClass: '',
    logoTileBg: '#0F1B2D',
    logoPeak: '#FFFFFF',
    chipColor: 'from-[#FFFFFF] via-[#C5CCD6] to-[#7E8999]',
    glowColor: '#0F1B2D',
    stripeColor: 'rgba(15, 27, 45, 0.16)',
    dropShadow:
      '0 28px 54px -16px rgba(0,0,0,0.72), 0 0 30px -12px rgba(255,255,255,0.28), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(15,27,45,0.28)',
  },
  gold: {
    /* Rich burnished champagne gold with dark crisp lettering */
    surface: 'bg-gradient-to-br from-[#FCE8AC] via-[#D8A540] to-[#8C6115]',
    backSurface: 'bg-gradient-to-br from-[#E6C26A] via-[#BA892A] to-[#734E10]',
    accentBar: 'bg-gradient-to-r from-[#1E1404] via-[#4A320C] to-[#1E1404]',
    border: 'border-[#FFF0C2]/80',
    textPrimary: 'text-[#1E1404]',
    textMuted: 'text-[#3D2908]',
    embossClass: '',
    logoTileBg: '#1E1404',
    logoPeak: '#FCE8AC',
    chipColor: 'from-[#FFF7D6] via-[#E1B24C] to-[#8F6514]',
    glowColor: '#1E1404',
    stripeColor: 'rgba(30, 20, 4, 0.16)',
    dropShadow:
      '0 28px 54px -16px rgba(0,0,0,0.75), 0 0 32px -12px rgba(232,181,72,0.34), inset 0 1px 0 rgba(255,248,220,0.9), inset 0 -1px 0 rgba(30,20,4,0.35)',
  },
  visa: {
    /* Crisp alabaster pearl-white card with bold navy & orange accent */
    surface: 'bg-gradient-to-br from-[#FFFFFF] via-[#F2F3F0] to-[#D6DBE3]',
    backSurface: 'bg-gradient-to-br from-[#F2F3F0] via-[#E2E5EB] to-[#C8CED8]',
    accentBar: 'bg-gradient-to-r from-[#E8631A] via-[#FF7D2E] to-[#E8631A]',
    border: 'border-white',
    textPrimary: 'text-[#0F1B2D]',
    textMuted: 'text-[#42526B]',
    embossClass: '',
    logoTileBg: '#0F1B2D',
    logoPeak: '#FFFFFF',
    chipColor: 'from-[#FDE68A] via-[#D9A73E] to-[#916714]',
    glowColor: '#E8631A',
    stripeColor: 'rgba(232, 99, 26, 0.22)',
    dropShadow:
      '0 28px 54px -16px rgba(0,0,0,0.72), 0 0 30px -14px rgba(255,255,255,0.24), inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(15,27,45,0.18)',
  },
}

export function CreditCardVisual({
  variant,
  maskedNumber = '4532  ••••  ••••  4829',
  cardholderLabel = 'ZENITH MEMBER',
  tierLabel,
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
          className={`bz-flip-face bz-brushed-metal relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border ${styles.surface} ${styles.border} ${
            compact ? 'p-4 sm:p-5' : 'p-6 sm:p-7'
          }`}
        >
          {interactive && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: tilt.active ? 1 : 0,
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 28%, transparent 58%)`,
                mixBlendMode: 'overlay',
              }}
              aria-hidden="true"
            />
          )}

          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 400 252"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <circle cx="352" cy="34" r="132" fill="none" stroke={styles.stripeColor} strokeWidth="1.5" />
            <circle cx="352" cy="34" r="172" fill="none" stroke={styles.stripeColor} strokeWidth="1" />
            <path
              d="M-20 220 Q 170 128 420 218 L 420 265 L -20 265 Z"
              fill={styles.glowColor}
              fillOpacity={variant === 'hero' ? '0.18' : '0.09'}
            />
          </svg>

          <div className={`absolute top-0 left-0 h-1 w-full ${styles.accentBar}`} aria-hidden="true" />

          <div
            className="relative flex h-full flex-col justify-between"
            style={{
              transform: tilt.active
                ? `translate(${tilt.tx}px, ${tilt.ty}px)`
                : 'translate(0,0)',
              transition: tilt.active ? 'transform 110ms ease-out' : 'transform 460ms ease',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <svg
                  width={compact ? 23 : 27}
                  height={compact ? 23 : 27}
                  viewBox="0 0 40 40"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect width="40" height="40" rx="8" fill={styles.logoTileBg} />
                  <path d="M8.5 27L20 11.5L31.5 27H26.4L20 18L13.6 27H8.5Z" fill={styles.logoPeak} />
                  <path d="M20 7.2L22.9 11.2H17.1L20 7.2Z" fill="#E8631A" />
                  <rect x="8.5" y="30" width="23" height="2.4" rx="1.2" fill="#E8631A" />
                </svg>
                <div className="font-wordmark flex items-baseline gap-1">
                  <span
                    className={`font-semibold tracking-[0.2em] uppercase ${styles.textMuted} ${
                      compact ? 'text-[7.5px]' : 'text-[8.5px]'
                    }`}
                  >
                    BANK
                  </span>
                  <span
                    className={`${styles.embossClass} font-extrabold tracking-[0.05em] uppercase ${styles.textPrimary} ${
                      compact ? 'text-[11.5px]' : 'text-[13.5px]'
                    }`}
                  >
                    ZENITH
                  </span>
                </div>
              </div>

              <Wifi
                className={`${styles.textMuted} rotate-90 ${compact ? 'h-4 w-4' : 'h-5 w-5'}`}
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </div>

            <div className="my-auto pt-1.5">
              <div
                className={`relative ${
                  compact ? 'h-6 w-9 rounded-[4px]' : 'h-8 w-11 rounded-[5px]'
                } border border-black/30 bg-gradient-to-br ${styles.chipColor} shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_2px_4px_rgba(0,0,0,0.35)]`}
                aria-hidden="true"
              >
                <span className="absolute top-1/3 left-0 h-px w-full bg-black/30" />
                <span className="absolute top-2/3 left-0 h-px w-full bg-black/30" />
                <span className="absolute top-0 left-1/3 h-full w-px bg-black/30" />
                <span className="absolute top-0 left-2/3 h-full w-px bg-black/30" />
                <span className="absolute inset-x-[34%] inset-y-[34%] rounded-[2px] border border-black/25" />
              </div>

              <p
                className={`${styles.embossClass} tabular-nums font-bold tracking-[0.16em] ${styles.textPrimary} ${
                  compact ? 'mt-2.5 text-[12.5px] sm:text-[13.5px]' : 'mt-3.5 text-[16px] sm:text-[19px]'
                }`}
              >
                {maskedNumber}
              </p>
            </div>

            <div className="flex items-end justify-between gap-2">
              <div>
                <p
                  className={`font-semibold tracking-[0.12em] uppercase ${styles.textMuted} ${
                    compact ? 'text-[7.5px]' : 'text-[8.5px]'
                  }`}
                >
                  Card Holder
                </p>
                <p
                  className={`${styles.embossClass} mt-0.5 font-bold tracking-[0.07em] ${styles.textPrimary} ${
                    compact ? 'text-[10px]' : 'text-[11.5px] sm:text-[12.5px]'
                  }`}
                >
                  {cardholderLabel}
                </p>
              </div>
              <p
                className={`font-wordmark ${styles.embossClass} font-extrabold tracking-[0.1em] uppercase ${styles.textPrimary} ${
                  compact ? 'text-[11.5px]' : 'text-[14px] sm:text-[15.5px]'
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
          className={`bz-flip-face bz-flip-back bz-brushed-metal flex aspect-[1.586/1] w-full flex-col overflow-hidden rounded-2xl border ${styles.backSurface} ${styles.border}`}
          aria-hidden={!flipped}
        >
          <div className="mt-5 h-9 w-full bg-[#080C14]" />
          <div className="mt-5 flex items-center gap-3 px-5">
            <div className="h-7 flex-1 rounded-sm bg-white/90" />
            <div className="rounded-sm bg-white px-2.5 py-1 text-center font-mono text-xs font-bold tracking-[0.15em] text-[#0F1B2D]">
              •••
            </div>
          </div>
          <div className={`mt-auto px-5 pb-4 text-[9px] leading-relaxed ${styles.textMuted}`}>
            <p className={`font-wordmark font-bold tracking-[0.08em] uppercase ${styles.textPrimary}`}>
              Bank Zenith Demo Card · {resolvedTier}
            </p>
            <p className="mt-0.5">
              Fictional demonstration asset. Activate online via first-time PIN
              setup using your issued card number and identity document ID.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
