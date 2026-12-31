import { useEffect, useRef, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  durationMs?: number
  format?: (n: number) => string
  className?: string
}

export function AnimatedNumber({
  value,
  durationMs = 700,
  format = (n) => Math.round(n).toLocaleString('en-US'),
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value)
      prevRef.current = value
      return
    }

    const from = prevRef.current
    const start = performance.now()
    let raf = 0

    const tick = (now: number) => {
      const elapsed = now - start
      const t = Math.min(1, elapsed / durationMs)
      /* Smooth cubic ease-out */
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(from + (value - from) * eased)
      if (t < 1) {
        raf = window.requestAnimationFrame(tick)
      } else {
        prevRef.current = value
      }
    }

    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [value, durationMs])

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>
}
