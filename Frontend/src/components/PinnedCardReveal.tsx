import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

interface ShardConfig {
  id: string
  kind: 'card-dark' | 'card-stone' | 'chip' | 'label' | 'cross'
  text?: string
  startX: number
  startY: number
  endX: number
  endY: number
  startRot: number
  endRot: number
  widthClass: string
}

/* Foreground credit-card-themed shards that part radially on scroll (like reference Sec 7) */
const SHARDS: ShardConfig[] = [
  {
    id: 'platinum-shard',
    kind: 'card-dark',
    text: 'PLATINUM · 40K',
    startX: -140,
    startY: -78,
    endX: -540,
    endY: -210,
    startRot: -8,
    endRot: -38,
    widthClass: 'w-44 sm:w-52',
  },
  {
    id: 'gold-shard',
    kind: 'card-stone',
    text: 'GOLD · 20K',
    startX: 145,
    startY: -72,
    endX: 520,
    endY: -195,
    startRot: 11,
    endRot: 42,
    widthClass: 'w-40 sm:w-48',
  },
  {
    id: 'visa-shard',
    kind: 'card-dark',
    text: 'VISA · 10K',
    startX: -115,
    startY: 84,
    endX: -490,
    endY: 225,
    startRot: 6,
    endRot: 36,
    widthClass: 'w-40 sm:w-48',
  },
  {
    id: 'chip-left',
    kind: 'chip',
    startX: -20,
    startY: -112,
    endX: -220,
    endY: -290,
    startRot: -14,
    endRot: -85,
    widthClass: 'w-14 h-10',
  },
  {
    id: 'pin-shard',
    kind: 'card-stone',
    text: 'PIN VERIFIED',
    startX: 120,
    startY: 82,
    endX: 495,
    endY: 215,
    startRot: -7,
    endRot: -34,
    widthClass: 'w-40 sm:w-44',
  },
  {
    id: 'score-500',
    kind: 'label',
    text: '500',
    startX: -210,
    startY: 6,
    endX: -610,
    endY: -10,
    startRot: -12,
    endRot: -62,
    widthClass: 'px-4 py-2',
  },
  {
    id: 'score-300',
    kind: 'label',
    text: '300',
    startX: 215,
    startY: 12,
    endX: 600,
    endY: 32,
    startRot: 10,
    endRot: 58,
    widthClass: 'px-4 py-2',
  },
  {
    id: 'cross-top',
    kind: 'cross',
    startX: 35,
    startY: 118,
    endX: 185,
    endY: 280,
    startRot: 0,
    endRot: 135,
    widthClass: 'text-2xl',
  },
]

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function PinnedCardReveal() {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    if (mq.matches) {
      setProgress(1)
      return
    }

    let rafId = 0
    const compute = () => {
      const el = wrapperRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight)
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable))
      setProgress(raw)
    }

    const onScroll = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(compute)
    }

    compute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  /* 3-phase timeline matching reference: 0..0.7 parting, 0.7..1 hold wide open */
  const partT = Math.min(1, progress / 0.7)
  const easedPart = 1 - Math.pow(1 - partT, 2.2)
  const glowScale = lerp(0.95, 1.18, progress)
  const glowRotate = lerp(0, -24, progress)
  const statementOpacity = reducedMotion ? 1 : lerp(0.32, 1, Math.min(1, progress / 0.48))
  const statementScale = reducedMotion ? 1 : lerp(0.92, 1, easedPart)

  return (
    <section
      ref={wrapperRef}
      className={`relative bg-[#0F1B2D] ${reducedMotion ? 'min-h-[520px]' : 'h-[205vh]'}`}
      aria-label="Bank Zenith reveal"
    >
      <div
        className={`${reducedMotion ? 'relative py-24' : 'sticky top-0 flex h-screen'} items-center justify-center overflow-hidden px-4`}
      >
        {/* Scrubbed radial orange ambient glow (only existing palette) */}
        <div
          className="pointer-events-none absolute h-[520px] w-[720px] rounded-full blur-[120px] will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(232,99,26,0.34) 0%, rgba(15,27,45,0) 70%)',
            transform: `scale(${glowScale}) rotate(${glowRotate}deg)`,
          }}
          aria-hidden="true"
        />

        {/* Hairline registration markers */}
        <span
          className="pointer-events-none absolute top-10 left-6 text-xs text-white/35"
          aria-hidden="true"
        >
          +
        </span>
        <span
          className="pointer-events-none absolute top-10 right-6 text-xs text-white/35"
          aria-hidden="true"
        >
          +
        </span>
        <span
          className="pointer-events-none absolute bottom-10 left-6 text-xs text-white/35"
          aria-hidden="true"
        >
          +
        </span>
        <span
          className="pointer-events-none absolute right-6 bottom-10 text-xs text-white/35"
          aria-hidden="true"
        >
          +
        </span>

        {/* Pinned core statement revealed beneath parting cards */}
        <div
          className="relative z-10 mx-auto max-w-4xl text-center will-change-transform"
          style={{
            opacity: statementOpacity,
            transform: `scale(${statementScale})`,
          }}
        >
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#E8631A] uppercase">
            Bank Zenith
          </p>
          <h2 className="mt-4 text-[clamp(2.4rem,8vw,6.2rem)] leading-[0.9] font-extrabold tracking-[-0.045em] text-white uppercase">
            Banking Beyond
            <br />
            Boundaries.
          </h2>
          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-white/65">
            Transparent score evaluation, instant virtual issuance, and audited
            first-time PIN setup — all inside one digital flow.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/signup"
              className="bz-btn-material inline-flex items-center gap-2 rounded-lg px-7 py-3.5 text-sm text-white"
            >
              Apply for a card
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/login"
              className="bz-btn-secondary inline-flex items-center rounded-lg px-6 py-3.5 text-sm"
            >
              Preview UI demo
            </Link>
          </div>
        </div>

        {/* Scattered foreground credit-card shards that fly outward radially */}
        {!reducedMotion &&
          SHARDS.map((shard) => {
            const tx = lerp(shard.startX, shard.endX, easedPart)
            const ty = lerp(shard.startY, shard.endY, easedPart)
            const rot = lerp(shard.startRot, shard.endRot, easedPart)
            const opacity = lerp(0.95, 0.08, Math.max(0, (partT - 0.55) / 0.45))

            return (
              <div
                key={shard.id}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 z-20 will-change-transform"
                style={{
                  transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${rot}deg)`,
                  opacity,
                }}
              >
                {shard.kind === 'card-dark' && (
                  <div
                    className={`${shard.widthClass} aspect-[1.586/1] rounded-xl border border-white/20 bg-[#0B1422]/92 p-4 text-white shadow-2xl backdrop-blur-sm`}
                  >
                    <div className="h-1 w-10 rounded-full bg-[#E8631A]" />
                    <div className="mt-4 h-5 w-7 rounded-sm border border-white/25 bg-[#F7F7F5]/20" />
                    <p className="tabular-nums mt-auto pt-3 text-[11px] font-bold tracking-[0.12em] text-white/85">
                      {shard.text}
                    </p>
                  </div>
                )}

                {shard.kind === 'card-stone' && (
                  <div
                    className={`${shard.widthClass} aspect-[1.586/1] rounded-xl border border-[#E5E7EB] bg-[#F7F7F5]/95 p-4 text-[#0F1B2D] shadow-2xl`}
                  >
                    <div className="h-1 w-10 rounded-full bg-[#0F1B2D]" />
                    <div className="mt-4 h-5 w-7 rounded-sm border border-[#0F1B2D]/20 bg-[#E8631A]/20" />
                    <p className="tabular-nums mt-auto pt-3 text-[11px] font-bold tracking-[0.12em] text-[#0F1B2D]">
                      {shard.text}
                    </p>
                  </div>
                )}

                {shard.kind === 'chip' && (
                  <div
                    className={`${shard.widthClass} rounded-md border border-[#E8631A]/60 bg-[#0F1B2D] shadow-xl`}
                  >
                    <div className="grid h-full w-full grid-cols-3 divide-x divide-[#E8631A]/40">
                      <div />
                      <div />
                      <div />
                    </div>
                  </div>
                )}

                {shard.kind === 'label' && (
                  <div
                    className={`${shard.widthClass} tabular-nums rounded-md border border-[#E8631A]/50 bg-[#0B1422]/90 text-sm font-extrabold tracking-[0.12em] text-[#E8631A] shadow-xl`}
                  >
                    {shard.text}
                  </div>
                )}

                {shard.kind === 'cross' && (
                  <span className={`${shard.widthClass} font-light text-[#E8631A]`}>
                    +
                  </span>
                )}
              </div>
            )
          })}

        {/* Scroll hint before parting completes */}
        {!reducedMotion && progress < 0.18 && (
          <p
            className="pointer-events-none absolute bottom-7 text-[11px] font-medium tracking-[0.16em] text-white/45 uppercase"
            aria-hidden="true"
          >
            Scroll to reveal ↓
          </p>
        )}
      </div>
    </section>
  )
}
