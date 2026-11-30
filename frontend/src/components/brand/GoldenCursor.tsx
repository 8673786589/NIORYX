import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

/*
 * Gold ring that trails the mouse (brand accent). The real cursor stays
 * visible: hiding it broke pointing inside dialogs, which render above
 * everything (the browser "top layer"). Mouse only; off for touch and
 * for reduced motion. Moves with a GPU transform, no React re-renders.
 */
export function GoldenCursor() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduce || !window.matchMedia('(pointer: fine)').matches) return
    const target = { x: -100, y: -100 }
    const pos = { x: -100, y: -100 }
    let frame = 0

    const tick = () => {
      pos.x += (target.x - pos.x) * 0.22
      pos.y += (target.y - pos.y) * 0.22
      el.style.transform = `translate3d(${pos.x - 14}px, ${pos.y - 14}px, 0)`
      frame = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.3 ? requestAnimationFrame(tick) : 0
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      target.x = event.clientX
      target.y = event.clientY
      el.style.opacity = '1'
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const onLeave = () => {
      el.style.opacity = '0'
    }

    window.addEventListener('pointermove', onMove)
    document.addEventListener('mouseleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [reduce])

  if (reduce) return null
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[9999] size-7 rounded-full border border-gold/60 opacity-0 transition-opacity duration-150 will-change-transform"
    />
  )
}
