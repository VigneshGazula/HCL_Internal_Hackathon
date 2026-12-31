import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  CARD_VARIANT_STYLES,
  CardFaceBack,
  CardFaceFront,
  type CreditCardVisualVariant,
} from './CreditCardVisual.tsx'

interface Interactive360CardProps {
  variant?: CreditCardVisualVariant
  maskedNumber?: string
  cardholderLabel?: string
  tierLabel?: string
  expiryLabel?: string
  compact?: boolean
  className?: string
}

const HALF_THICKNESS = 2.2
const MID_LAYERS = [-1.4, -0.7, 0, 0.7, 1.4]

/** Normalize any angle to 0..359 integer degrees for the live readout. */
function normalizeDeg(deg: number): number {
  const m = deg % 360
  return Math.round(m < 0 ? m + 360 : m)
}

export function Interactive360Card({
  variant = 'hero',
  maskedNumber = '4532  ••••  ••••  4829',
  cardholderLabel = 'BANK ZENITH MEMBER',
  tierLabel = 'ZENITH',
  expiryLabel = '09/29',
  compact = true,
  className = '',
}: Interactive360CardProps) {
  const styles = CARD_VARIANT_STYLES[variant]

  // Rotation state refs for silky 60fps pointer dragging + inertia
  const rotYRef = useRef(0)
  const rotXRef = useRef(0)
  const velYRef = useRef(0)
  const velXRef = useRef(0)
  const draggingRef = useRef(false)
  const movedDistRef = useRef(0)
  const lastXRef = useRef(0)
  const lastYRef = useRef(0)
  const lastTimeRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const animTargetRef = useRef<number | null>(null)
  const hasInteractedRef = useRef(false)

  const [rot, setRot] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const stopLoop = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  const startPhysicsLoop = () => {
    stopLoop()
    const tick = () => {
      if (draggingRef.current) {
        rafRef.current = null
        return
      }

      if (animTargetRef.current !== null) {
        // Smooth ease to flip / 360 target
        const targetY = animTargetRef.current
        const diffY = targetY - rotYRef.current
        rotYRef.current += diffY * 0.14
        rotXRef.current *= 0.85

        setRot({ x: rotXRef.current, y: rotYRef.current })

        if (Math.abs(diffY) < 0.2 && Math.abs(rotXRef.current) < 0.2) {
          rotYRef.current = targetY
          rotXRef.current = 0
          animTargetRef.current = null
          setRot({ x: 0, y: rotYRef.current })
          rafRef.current = null
          return
        }
        rafRef.current = window.requestAnimationFrame(tick)
        return
      }

      // Free momentum inertia after drag release
      rotYRef.current += velYRef.current
      rotXRef.current += velXRef.current
      rotXRef.current = Math.max(-28, Math.min(28, rotXRef.current))

      // Damping & gentle pitch leveling back toward upright
      velYRef.current *= 0.93
      velXRef.current *= 0.88
      rotXRef.current *= 0.91

      setRot({ x: rotXRef.current, y: rotYRef.current })

      if (
        Math.abs(velYRef.current) < 0.05 &&
        Math.abs(velXRef.current) < 0.05 &&
        Math.abs(rotXRef.current) < 0.15
      ) {
        velYRef.current = 0
        velXRef.current = 0
        rotXRef.current = 0
        setRot({ x: 0, y: rotYRef.current })
        rafRef.current = null
        return
      }

      rafRef.current = window.requestAnimationFrame(tick)
    }

    rafRef.current = window.requestAnimationFrame(tick)
  }

  // Subtle one-time discovery tilt on mount so visitors see the card is 3D
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let demoRaf = 0
    const start = performance.now()
    const delayMs = 750
    const durationMs = 1550

    const step = (now: number) => {
      if (hasInteractedRef.current) return
      const elapsed = now - start - delayMs
      if (elapsed < 0) {
        demoRaf = window.requestAnimationFrame(step)
        return
      }
      if (elapsed >= durationMs) {
        rotYRef.current = 0
        rotXRef.current = 0
        setRot({ x: 0, y: 0 })
        return
      }
      const p = elapsed / durationMs
      const swayY = Math.sin(p * Math.PI * 2) * (1 - p) * 18
      const swayX = Math.sin(p * Math.PI) * (1 - p) * 5
      rotYRef.current = swayY
      rotXRef.current = swayX
      setRot({ x: swayX, y: swayY })
      demoRaf = window.requestAnimationFrame(step)
    }

    demoRaf = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(demoRaf)
      stopLoop()
    }
  }, [])

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    hasInteractedRef.current = true
    animTargetRef.current = null
    stopLoop()

    draggingRef.current = true
    setIsDragging(true)
    movedDistRef.current = 0
    lastXRef.current = e.clientX
    lastYRef.current = e.clientY
    lastTimeRef.current = performance.now()
    velXRef.current = 0
    velYRef.current = 0

    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return

    const dx = e.clientX - lastXRef.current
    const dy = e.clientY - lastYRef.current
    const now = performance.now()
    const dt = Math.max(8, now - lastTimeRef.current)

    movedDistRef.current += Math.hypot(dx, dy)

    // Horizontal drag turns full 360°+, vertical drag gently pitches
    const dRotY = dx * 0.65
    const dRotX = -dy * 0.28

    rotYRef.current += dRotY
    rotXRef.current = Math.max(-28, Math.min(28, rotXRef.current + dRotX))

    velYRef.current = (dRotY / dt) * 16.6
    velXRef.current = (dRotX / dt) * 16.6

    lastXRef.current = e.clientX
    lastYRef.current = e.clientY
    lastTimeRef.current = now

    setRot({ x: rotXRef.current, y: rotYRef.current })
  }

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    setIsDragging(false)

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    // Crisp tap/click flips the card cleanly to the opposite face
    if (movedDistRef.current < 6) {
      const currentHalfTurns = Math.round(rotYRef.current / 180)
      animTargetRef.current = (currentHalfTurns + 1) * 180
      velXRef.current = 0
      velYRef.current = 0
      startPhysicsLoop()
      return
    }

    // Clamp runaway inertia speed so spinning feels weighted and luxurious
    velYRef.current = Math.max(-18, Math.min(18, velYRef.current))
    velXRef.current = Math.max(-4, Math.min(4, velXRef.current))
    startPhysicsLoop()
  }

  const triggerFlip = () => {
    hasInteractedRef.current = true
    const currentHalfTurns = Math.round(rotYRef.current / 180)
    animTargetRef.current = (currentHalfTurns + 1) * 180
    velXRef.current = 0
    velYRef.current = 0
    startPhysicsLoop()
  }

    const showFace = (back: boolean) => {
      hasInteractedRef.current = true
      const currentTurns = Math.round(rotYRef.current / 360) * 360
      animTargetRef.current = back ? currentTurns + 180 : currentTurns
      velXRef.current = 0
      velYRef.current = 0
      startPhysicsLoop()
    }

    const displayAngle = normalizeDeg(rot.y)
    const showingBack = displayAngle > 90 && displayAngle < 270

    // Specular highlight glides smoothly across the metal as the card turns
    const rad = (rot.y * Math.PI) / 180
    const lightX = 50 + Math.sin(rad) * 44
    const lightY = 38 - Math.sin((rot.x * Math.PI) / 180) * 28
    const glareStrength = 0.22 + Math.abs(Math.sin(rad)) * 0.58

    const dynamicGlare = {
      opacity: isDragging || Math.abs(rot.y % 360) > 2 ? glareStrength : 0.14,
      background: `radial-gradient(circle at ${lightX}% ${lightY}%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.08) 32%, transparent 64%)`,
    }

    return (
      <div className={`flex flex-col items-center ${className}`}>
        {/* 360° Interactive Stage */}
        <div
          className="w-full touch-none select-none"
          style={{ perspective: '1250px' }}
        >
          <div
            role="button"
            tabIndex={0}
            aria-label={`Interactive 360-degree ${tierLabel} card. Drag to rotate or click to flip between front and back details.`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                triggerFlip()
              } else if (e.key === 'ArrowRight') {
                hasInteractedRef.current = true
                animTargetRef.current = rotYRef.current + 45
                startPhysicsLoop()
              } else if (e.key === 'ArrowLeft') {
                hasInteractedRef.current = true
                animTargetRef.current = rotYRef.current - 45
                startPhysicsLoop()
              }
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-[#E8631A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0F1B2D] ${isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rot.x.toFixed(2)}deg) rotateY(${rot.y.toFixed(2)}deg)`,
            }}
          >
            {/* Solid milled metal inner edge layers visible at 90° / 270° */}
            {MID_LAYERS.map((z) => (
              <div
                key={z}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[18px] border border-white/15"
                style={{
                  backgroundColor: styles.edgeColor,
                  transform: `translateZ(${z}px)`,
                }}
              />
            ))}

            {/* FRONT FACE */}
            <div
              className="relative"
              style={{
                transform: `translateZ(${HALF_THICKNESS}px)`,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              aria-hidden={showingBack}
            >
              <CardFaceFront
                variant={variant}
                maskedNumber={maskedNumber}
                cardholderLabel={cardholderLabel}
                tierLabel={tierLabel}
                expiryLabel={expiryLabel}
                compact={compact}
                glareStyle={dynamicGlare}
              />
            </div>

            {/* BACK FACE */}
            <div
              className="absolute inset-0"
              style={{
                transform: `rotateY(180deg) translateZ(${HALF_THICKNESS}px)`,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              aria-hidden={!showingBack}
            >
              <CardFaceBack
                variant={variant}
                tierLabel={tierLabel}
                cvvLabel="482"
                compact={compact}
                glareStyle={dynamicGlare}
              />
            </div>
          </div>
        </div>

          {/* Minimal Front / Back toggle */}
          <div className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0B1422]/80 p-0.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => showFace(false)}
              aria-pressed={!showingBack}
              className={`cursor-pointer rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.1em] uppercase transition-colors ${!showingBack
                  ? 'bg-[#E8631A] text-white'
                  : 'text-white/65 hover:text-white'
                }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => showFace(true)}
              aria-pressed={showingBack}
              className={`cursor-pointer rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.1em] uppercase transition-colors ${showingBack
                  ? 'bg-[#E8631A] text-white'
                  : 'text-white/65 hover:text-white'
                }`}
            >
              Back
            </button>
          </div>
        </div>
        )
}
