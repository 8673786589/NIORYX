import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

/*
 * The intro's canvas: "signal from noise".
 *   0.0s  hundreds of dim points drift (ordinary payments)
 *   1.4s  a few points light up (gold = suspicious, red = fraud)
 *   2.8s  lines connect them into a network; the noise fades back
 * The pointer gently pushes nearby points. Reduced motion: final frame only.
 */

type Dot = { x: number; y: number; vx: number; vy: number; r: number; a: number }

const REVEAL_AT = 1.4
const CONNECT_AT = 2.8
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

// Signal points, as fractions of the screen (a loose path on the right).
const SIGNALS: Array<{ x: number; y: number; fraud: boolean }> = [
  { x: 0.56, y: 0.7, fraud: false },
  { x: 0.63, y: 0.55, fraud: false },
  { x: 0.7, y: 0.62, fraud: true },
  { x: 0.74, y: 0.42, fraud: false },
  { x: 0.81, y: 0.5, fraud: true },
  { x: 0.79, y: 0.3, fraud: false },
  { x: 0.88, y: 0.36, fraud: false },
  { x: 0.86, y: 0.2, fraud: true },
  { x: 0.67, y: 0.33, fraud: false },
]
const LINKS: Array<[number, number]> = [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [5, 6], [5, 7], [3, 8], [8, 5], [2, 4]]

export function SignalField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const css = getComputedStyle(document.documentElement)
    const color = (name: string) => css.getPropertyValue(name).trim()
    const grey = color('--color-fg-3')
    const gold = color('--color-gold')
    const red = color('--color-risk-critical')

    let width = 0
    let height = 0
    let dots: Dot[] = []
    let frame = 0
    const pointer = { x: -9999, y: -9999 }
    const start = performance.now()

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(900, Math.round((width * height) / 1500))
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: 0.6 + Math.random() * 0.9,
        a: 0.18 + Math.random() * 0.35,
      }))
    }

    const draw = (now: number) => {
      const t = reduce ? 10 : (now - start) / 1000
      const reveal = ease((t - REVEAL_AT) / 1.1)
      const connect = ease((t - CONNECT_AT) / 1.2)
      ctx.clearRect(0, 0, width, height)

      // Noise: drifting points, pushed away from the pointer.
      ctx.fillStyle = grey
      for (const d of dots) {
        if (!reduce) {
          d.x = (d.x + d.vx + width) % width
          d.y = (d.y + d.vy + height) % height
        }
        const dx = d.x - pointer.x
        const dy = d.y - pointer.y
        const dist = Math.hypot(dx, dy)
        let x = d.x
        let y = d.y
        let a = d.a * (1 - 0.55 * connect)
        if (dist < 120) {
          const push = (1 - dist / 120) * 14
          x += (dx / (dist || 1)) * push
          y += (dy / (dist || 1)) * push
          a = Math.min(0.9, a + 0.35 * (1 - dist / 120))
        }
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(x, y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Signal: the pattern hidden in the noise.
      const pts = SIGNALS.map((s, i) => ({
        x: s.x * width + Math.sin(t * 0.5 + i) * 3,
        y: s.y * height + Math.cos(t * 0.4 + i) * 3,
        fraud: s.fraud,
      }))

      if (connect > 0) {
        ctx.lineWidth = 1
        LINKS.forEach(([a, b], i) => {
          const p = ease(connect * 1.6 - i * 0.06)
          if (p <= 0) return
          const A = pts[a]
          const B = pts[b]
          ctx.globalAlpha = 0.55 * p
          ctx.strokeStyle = A.fraud || B.fraud ? red : gold
          ctx.beginPath()
          ctx.moveTo(A.x, A.y)
          ctx.lineTo(A.x + (B.x - A.x) * p, A.y + (B.y - A.y) * p)
          ctx.stroke()
        })
      }

      if (reveal > 0) {
        pts.forEach((p, i) => {
          const pulse = reduce ? 1 : 1 + 0.15 * Math.sin(t * 2.2 + i)
          const r = (2 + (p.fraud ? 2.6 : 1.8) * reveal) * pulse
          ctx.globalAlpha = reveal
          ctx.fillStyle = p.fraud ? red : gold
          ctx.shadowColor = p.fraud ? red : gold
          ctx.shadowBlur = 18 * reveal
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
          if (p.fraud && connect > 0.6) {
            ctx.globalAlpha = 0.35 * connect * (reduce ? 1 : 0.6 + 0.4 * Math.sin(t * 2 + i))
            ctx.strokeStyle = red
            ctx.beginPath()
            ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2)
            ctx.stroke()
          }
        })
      }

      ctx.globalAlpha = 1
      if (!reduce) frame = requestAnimationFrame(draw)
    }

    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      pointer.x = event.clientX - box.left
      pointer.y = event.clientY - box.top
      if (reduce) draw(performance.now())
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    resize()
    frame = requestAnimationFrame(draw)
    const observer = new ResizeObserver(() => {
      resize()
      if (reduce) draw(performance.now())
    })
    observer.observe(canvas)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
