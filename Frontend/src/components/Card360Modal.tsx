import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { RotateCcw, RotateCw, ShieldCheck, Wifi, X } from 'lucide-react'
import type { BackendCardType } from '../api/auth.ts'

interface Card360ModalProps {
  open: boolean
  onClose: () => void
  cardType: BackendCardType
  maskedNumber: string
  cardholderLabel: string
  creditLimitText: string
  statusLabel: string
}

const TIER_GRADIENTS: Record<
  BackendCardType,
  { front: string; back: string; accent: string; chip: string }
> = {
  PLATINUM: {
    front: 'from-[#1B2433] via-[#2F3B4D] to-[#121926]',
    back: 'from-[#141C28] via-[#253042] to-[#0E141E]',
    accent: '#CBD5E1',
    chip: 'from-[#ECEFF4] via-[#B8C2D1] to-[#7D8A9C]',
  },
  GOLD: {
    front: 'from-[#3A2912] via-[#70501D] to-[#261A0A]',
    back: 'from-[#2A1D0B] via-[#523A14] to-[#1D1307]',
    accent: '#E9B95B',
    chip: 'from-[#FCE7A2] via-[#D6A43E] to-[#916A14]',
  },
  VISA: {
    front: 'from-[#17243A] via-[#1F3A60] to-[#14233C]',
    back: 'from-[#111B2D] via-[#1A2F4E] to-[#0E1829]',
    accent: '#E8631A',
    chip: 'from-[#F6D379] via-[#D9AA3C] to-[#9E751C]',
  },
}

export function Card360Modal({
  open,
  onClose,
  cardType,
  maskedNumber,
  cardholderLabel,
  creditLimitText,
  statusLabel,
}: Card360ModalProps) {
  const [rotY, setRotY] = useState(12)
  const [rotX, setRotX] = useState(-8)
  const [autoSpin, setAutoSpin] = useState(false)
  const dragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!open) return
    setRotY(12)
    setRotX(-8)
    setAutoSpin(false)
  }, [open])

  useEffect(() => {
    if (!open || !autoSpin) return
    let frameId = 0
    const tick = () => {
      setRotY((prev) => (prev + 0.6) % 360)
      frameId = window.requestAnimationFrame(tick)
    }
    frameId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frameId)
  }, [open, autoSpin])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const palette = TIER_GRADIENTS[cardType]
  const normalizedY = ((Math.round(rotY) % 360) + 360) % 360
  const showingBack = normalizedY > 90 && normalizedY < 270

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true
    setAutoSpin(false)
    lastPos.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const dx = e.clientX - lastPos.current.x
    const dy = e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }
    setRotY((prev) => prev + dx * 0.65)
    setRotX((prev) => Math.max(-55, Math.min(55, prev - dy * 0.45)))
  }

  const handlePointerUp = () => {
    dragging.current = false
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B14]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="360 degree credit card viewer"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#0B1422] p-6 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.18em] text-[#E8631A] uppercase">
              360° Interactive Card View
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Zenith {cardType} · {statusLabel}
            </h2>
            <p className="mt-1 text-xs text-white/55">
              Drag anywhere on the card to rotate 360° and inspect front &amp;
              back details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 360 viewer"
            className="rounded-xl border border-white/15 bg-white/5 p-2 text-white/70 transition-colors hover:border-[#E8631A] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="mt-6 flex h-72 cursor-grab items-center justify-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_center,rgba(232,99,26,0.16),rgba(8,14,25,0.9))] select-none active:cursor-grabbing sm:h-80"
          style={{ perspective: '1200px', touchAction: 'none' }}
        >
          <div
            className="relative h-52 w-80 transition-transform duration-75 ease-out sm:h-56 sm:w-[356px]"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            }}
          >
            {/* FRONT FACE */}
            <div
              className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br ${palette.front} p-5 text-white shadow-2xl`}
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  background: `radial-gradient(circle at ${50 + Math.sin((rotY * Math.PI) / 180) * 35}% 30%, rgba(255,255,255,0.45), transparent 60%)`,
                }}
              />
              <div className="relative flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold tracking-[0.22em] text-white/60 uppercase">
                    Bank Zenith
                  </span>
                  <p
                    className="text-xs font-extrabold tracking-[0.14em] uppercase"
                    style={{ color: palette.accent }}
                  >
                    {cardType}
                  </p>
                </div>
                <Wifi className="h-5 w-5 rotate-90 text-white/75" />
              </div>

              <div className="relative flex items-center gap-3">
                <div
                  className={`h-8 w-11 rounded-md bg-gradient-to-br ${palette.chip} shadow-inner`}
                />
                <span className="text-[10px] font-semibold tracking-widest text-white/50 uppercase">
                  EMV Contactless
                </span>
              </div>

              <div className="relative space-y-2">
                <p className="tabular-nums font-mono text-base font-bold tracking-[0.18em] text-white sm:text-lg">
                  {maskedNumber}
                </p>
                <div className="flex items-end justify-between text-[11px]">
                  <div>
                    <span className="block text-[9px] tracking-widest text-white/45 uppercase">
                      Cardholder
                    </span>
                    <span className="font-bold tracking-wider uppercase">
                      {cardholderLabel}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] tracking-widest text-white/45 uppercase">
                      Limit
                    </span>
                    <span className="tabular-nums font-bold">
                      {creditLimitText}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BACK FACE */}
            <div
              className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br ${palette.back} py-5 text-white shadow-2xl`}
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              {/* Magnetic Stripe */}
              <div className="h-10 w-full bg-[#070B12] shadow-inner" />

              {/* Signature & CVV */}
              <div className="px-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-8 flex-1 items-center rounded bg-slate-200/90 px-3 font-mono text-[11px] italic text-slate-700">
                    {cardholderLabel}
                  </div>
                  <div className="flex h-8 items-center rounded bg-white px-3 font-mono text-xs font-extrabold text-slate-900">
                    CVV •••
                  </div>
                </div>
              </div>

              {/* Security & Support Footer */}
              <div className="flex items-center justify-between px-5 text-[10px] text-white/60">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
                  24/7 Zenith Concierge · Zero Liability
                </span>
                <span className="font-bold tracking-widest text-white/80 uppercase">
                  {cardType}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Controls Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-white/60">
            <span className="rounded-md bg-white/5 px-2.5 py-1 font-mono text-[11px] text-white">
              {showingBack ? 'Back Face' : 'Front Face'} · {normalizedY}°
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoSpin(false)
                setRotY((prev) => prev + 180)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E8631A] hover:text-[#E8631A]"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Flip Front / Back
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                autoSpin
                  ? 'border-[#E8631A] bg-[#E8631A]/20 text-[#FFB380]'
                  : 'border-white/15 bg-white/5 text-white hover:border-[#E8631A]'
              }`}
            >
              {autoSpin ? 'Pause Spin' : 'Auto-Spin 360°'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoSpin(false)
                setRotX(-8)
                setRotY(12)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-white/35"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
