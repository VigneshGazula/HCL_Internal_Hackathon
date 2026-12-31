import { useId } from 'react'

interface ZenithMarkProps {
  /** Base color of the Z body (defaults to white for dark surfaces). */
  color?: string
  /** Gradient edge color for the ascending swoosh & star. */
  accentColor?: string
  /** Bright mid-highlight color for the swoosh & star. */
  accentHighlight?: string
  /** Rendered height in pixels (width scales proportionally). */
  height?: number
  className?: string
}

/**
 * Architectural Bank Zenith emblem:
 * Dynamic italic Z sliced by an ascending orange swoosh, crowned with a 4-point zenith star.
 * Uses an SVG knockout mask so the separation stays crisp on any surface color.
 */
export function ZenithMark({
  color = '#FFFFFF',
  accentColor = '#E8631A',
  accentHighlight = '#F5873B',
  height = 36,
  className = '',
}: ZenithMarkProps) {
  const uid = useId().replace(/:/g, '')
  const maskId = `bz-z-mask-${uid}`
  const swooshGradId = `bz-swoosh-${uid}`
  const starGradId = `bz-star-${uid}`
  const width = Math.round(height * (102 / 86))

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 102 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={swooshGradId}
          x1="4"
          y1="82"
          x2="94"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={accentColor} />
          <stop offset="55%" stopColor={accentHighlight} />
          <stop offset="100%" stopColor={accentColor} />
        </linearGradient>

        <linearGradient
          id={starGradId}
          x1="82"
          y1="3"
          x2="82"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={accentHighlight} />
          <stop offset="100%" stopColor={accentColor} />
        </linearGradient>

        {/* True transparent cutout where the ascending swoosh slices through the Z */}
        <mask id={maskId}>
          <rect width="102" height="86" fill="white" />
          <path
            d="M2 82 C 19 54, 48 36, 95 29 C 56 42, 28 59, 2 82 Z"
            fill="black"
            stroke="black"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Bold slanted Z with transparent swoosh channel */}
      <path
        d="M21 26 H80 L47 59 H83 L75 73 H10 L43 40 H13 L21 26 Z"
        fill={color}
        mask={`url(#${maskId})`}
      />

      {/* Ascending theme-orange swoosh */}
      <path
        d="M2 82 C 19 54, 48 36, 95 29 C 56 42, 28 59, 2 82 Z"
        fill={`url(#${swooshGradId})`}
      />

      {/* Concave 4-point zenith star */}
      <path
        d="M82 3.5 C83.4 11.8 84.5 13.8 93 16 C84.5 18.2 83.4 20.2 82 28.5 C80.6 20.2 79.5 18.2 71 16 C79.5 13.8 80.6 11.8 82 3.5 Z"
        fill={`url(#${starGradId})`}
      />
    </svg>
  )
}

interface BrandLogoProps {
  variant?: 'light' | 'dark'
  showTagline?: boolean
  size?: 'sm' | 'md'
}

export function BrandLogo({
  variant = 'light',
  showTagline = false,
  size = 'md',
}: BrandLogoProps) {
  const isDark = variant === 'dark'
  const markHeight = size === 'sm' ? 32 : 40
  const primary = isDark ? '#FFFFFF' : '#0F1B2D'

  return (
    <div className="inline-flex items-center gap-2.5 select-none sm:gap-3">
      <ZenithMark color={primary} height={markHeight} />

      {/* Sleek tapered vertical divider matching the original emblem composition */}
      <svg
        width="3"
        height={size === 'sm' ? 28 : 34}
        viewBox="0 0 3 34"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M1.5 0 L2.6 5 V29 L1.5 34 L0.4 29 V5 L1.5 0 Z"
          fill={isDark ? 'rgba(255,255,255,0.42)' : 'rgba(15,27,45,0.38)'}
        />
      </svg>

      {/* Bold left-aligned stacked banking wordmark */}
      <div className="font-wordmark flex flex-col justify-center leading-none">
        <span
          className={`font-bold uppercase ${
            size === 'sm'
              ? 'text-[9.5px] tracking-[0.26em]'
              : 'text-[11px] tracking-[0.28em]'
          } ${isDark ? 'text-white/90' : 'text-[#0F1B2D]/85'}`}
        >
          BANK
        </span>
        <span
          className={`mt-0.5 font-extrabold tracking-[0.04em] uppercase ${
            size === 'sm' ? 'text-[16px]' : 'text-[20px]'
          } ${isDark ? 'text-white' : 'text-[#0F1B2D]'}`}
        >
          ZENITH
        </span>
        {showTagline && (
          <span
            className={`mt-1.5 font-sans text-[10px] font-normal tracking-[0.04em] ${
              isDark ? 'text-white/55' : 'text-[#525F72]'
            }`}
          >
            Banking Beyond Boundaries.
          </span>
        )}
      </div>
    </div>
  )
}
