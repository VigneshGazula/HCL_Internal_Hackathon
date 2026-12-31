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
  const markSize = size === 'sm' ? 32 : 38

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Crisp Zenith Horizon Crest */}
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="9"
          fill={isDark ? '#172842' : '#0F1B2D'}
          stroke={isDark ? 'rgba(255,255,255,0.28)' : 'none'}
          strokeWidth="1.2"
        />
        <path
          d="M8.5 27L20 11.5L31.5 27H26.4L20 18L13.6 27H8.5Z"
          fill="#FFFFFF"
        />
        <path d="M20 7.2L22.9 11.2H17.1L20 7.2Z" fill="#E8631A" />
        <rect x="8.5" y="30" width="23" height="2.4" rx="1.2" fill="#E8631A" />
      </svg>

      {/* Flagship Sora geometric banking wordmark */}
      <div className="flex flex-col leading-none">
        <div className="font-wordmark flex items-baseline gap-1.5">
          <span
            className={`text-[10px] font-semibold tracking-[0.26em] uppercase ${
              isDark ? 'text-white/75' : 'text-[#525F72]'
            }`}
          >
            BANK
          </span>
          <span
            className={`font-extrabold tracking-[0.04em] uppercase ${
              size === 'sm' ? 'text-[17px]' : 'text-[20px]'
            } ${isDark ? 'text-white' : 'text-[#0F1B2D]'}`}
          >
            ZENITH<span className="text-[#E8631A]">.</span>
          </span>
        </div>
        {showTagline && (
          <span
            className={`mt-1.5 text-[10px] font-medium tracking-[0.06em] ${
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
