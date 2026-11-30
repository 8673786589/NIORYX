import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

/**
 * Animates a number from its previous value to `target` (ease-out).
 * With "reduce motion" on, it returns the target straight away.
 */
export function useCountUp(target: number, duration = 700) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    if (reduce) return
    const start = performance.now()
    const initial = from.current
    let frame = 0

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      const value = initial + (target - initial) * eased
      from.current = value
      setDisplay(value)
      if (progress < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduce])

  return reduce ? target : display
}
