import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

/*
 * Full-screen canvas: "data storm → reveal". One point per grid cell, so
 * the whole screen is always filled (no empty half).
 *
 *   0.0s  STORM    thousands of points stream through a flow field (with trails)
 *   1.8s  SETTLE   each point lands in its cell, left to right: order emerges
 *   3.0s  SCAN     a scan line sweeps across; suspicious points turn red
 *   4.4s  PATTERN  red points pull into rings and link up: the hidden pattern
 *   5.6s+ IDLE     calm grid, slow ripples, rings breathe; the pointer is a lens
 *
 * It is an illustration: the real numbers are in the text, not the dots.
 * mode="ambient" (sign-in page) and reduced motion skip to the final state.
 */

export const STORM_END = 1.8
export const SETTLE_END = 3.0
export const SCAN_END = 4.4
export const PATTERN_END = 5.6

type Dot = {
  x: number
  y: number
  vx: number
  vy: number
  gx: number
  gy: number
  fx: number
  fy: number
  fraud: boolean
  delay: number
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 3
const easeInOut = (v: number) => {
  const t = clamp01(v)
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

export function DataStorm({ mode = 'intro' }: { mode?: 'intro' | 'ambient' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const css = getComputedStyle(document.documentElement)
    const color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
    const INK = color('--color-ink', '#07090c')
    const GREY = color('--color-fg-3', '#7d8794')
    const SIGNAL = color('--color-signal', '#5ee6d8')
    const RED = color('--color-risk-critical', '#ff5d6c')
    const GOLD = color('--color-gold', '#d6b36a')

    const still = reduce || mode === 'ambient'
    // Ambient / still: start in the finished state.
    const offset = still ? PATTERN_END + 1 : 0
    const start = performance.now()

    let width = 0
    let height = 0
    let dots: Dot[] = []
    let links: Array<[number, number]> = []
    let centres: Array<{ x: number; y: number }> = []
    let frame = 0
    const pointer = { x: -9999, y: -9999 }

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Grid spacing grows on huge screens to cap the point count (~7k).
      let gap = width < 640 ? 15 : 18
      while ((width / gap) * (height / gap) > 7000) gap += 2
      const cols = Math.ceil(width / gap) + 1
      const rows = Math.ceil(height / gap) + 1
      const ox = (width - (cols - 1) * gap) / 2
      const oy = (height - (rows - 1) * gap) / 2

      // Rings sit around the edges so the centre stays clear for text.
      const narrow = width < 700
      const spots = narrow
        ? [[0.86, 0.075], [0.86, 0.88]] // clear of the logo and footer
        : [[0.13, 0.27], [0.87, 0.25], [0.11, 0.76], [0.89, 0.74], [0.5, 0.11]]
      centres = spots.map(([x, y]) => ({ x: x * width, y: y * height }))
      const perRing = narrow ? 9 : 22
      const ringCount = new Array(centres.length).fill(0)

      dots = []
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const gx = ox + c * gap
          const gy = oy + r * gap
          dots.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 0,
            vy: 0,
            gx,
            gy,
            fx: gx,
            fy: gy,
            fraud: false,
            delay: Math.random() * 0.5,
          })
        }
      }

      // Pick "suspicious" points, spread across the grid, and assign each
      // to its nearest ring on a phyllotaxis spiral (looks designed).
      const order = dots.map((_, i) => i).sort(() => Math.random() - 0.5)
      const members: number[][] = centres.map(() => [])
      for (const i of order) {
        if (members.every((m) => m.length >= perRing)) break
        const d = dots[i]
        let best = -1
        let bestDist = Infinity
        centres.forEach((c, k) => {
          if (ringCount[k] >= perRing) return
          const dist = Math.hypot(c.x - d.gx, c.y - d.gy)
          if (dist < bestDist) {
            bestDist = dist
            best = k
          }
        })
        if (best < 0) continue
        const n = ringCount[best]++
        const radius = 6 + Math.sqrt(n) * (narrow ? 8 : 15)
        d.fraud = true
        d.fx = centres[best].x + Math.cos(n * GOLDEN) * radius
        d.fy = centres[best].y + Math.sin(n * GOLDEN) * radius
        members[best].push(i)
      }

      // Each ring member links to its nearest earlier member.
      links = []
      for (const m of members) {
        for (let a = 1; a < m.length; a++) {
          let best = m[0]
          let bestDist = Infinity
          for (let b = 0; b < a; b++) {
            const dist = Math.hypot(dots[m[a]].fx - dots[m[b]].fx, dots[m[a]].fy - dots[m[b]].fy)
            if (dist < bestDist) {
              bestDist = dist
              best = m[b]
            }
          }
          links.push([m[a], best])
        }
      }
    }

    const draw = (now: number) => {
      const t = still ? offset : (now - start) / 1000
      const time = (now - start) / 1000 // for idle motion only

      // Trails during the storm, fading out as the grid settles.
      const fade = t < SETTLE_END ? 0.14 + 0.86 * easeOut((t - STORM_END) / (SETTLE_END - STORM_END)) : 1
      if (fade >= 1) {
        ctx.clearRect(0, 0, width, height)
      } else {
        ctx.globalAlpha = fade
        ctx.fillStyle = INK
        ctx.fillRect(0, 0, width, height)
      }

      const scanX = (easeInOut((t - SETTLE_END) / (SCAN_END - SETTLE_END)) * 1.15 - 0.075) * width
      const scanning = t > SETTLE_END && t < SCAN_END + 0.2
      const idle = clamp01((t - SCAN_END) / 1.2) // grid dims as the pattern forms
      const cx = width / 2
      const cy = height / 2
      const ripple = still && reduce ? -1 : (time * 140) % (Math.hypot(cx, cy) + 300)

      // Pass 1: ordinary points.
      ctx.fillStyle = GREY
      for (const d of dots) {
        if (t < SETTLE_END + 0.6) {
          // Flow field: a slowly turning river of points.
          const angle = Math.sin(d.x * 0.0035 + t * 0.7) * 1.4 + Math.cos(d.y * 0.004 - t * 0.5) * 1.1
          d.vx = d.vx * 0.9 + Math.cos(angle) * 0.55
          d.vy = d.vy * 0.9 + Math.sin(angle) * 0.55
          d.x = (d.x + d.vx + width) % width
          d.y = (d.y + d.vy + height) % height
        }
        const land = still ? 1 : easeOut((t - STORM_END - (d.gx / width) * 0.55 - d.delay * 0.3) / 0.75)
        let x = d.x + (d.gx - d.x) * land
        let y = d.y + (d.gy - d.y) * land
        if (d.fraud && t > SCAN_END - 0.4) continue // drawn in pass 3

        // Bright while streaming, calmer once a point has landed in the grid.
        let a = 0.6 - 0.3 * land - 0.08 * idle
        // Ripple ring in the idle state.
        if (ripple > 0 && idle > 0) {
          const dist = Math.hypot(d.gx - cx, d.gy - cy)
          const w = Math.abs(dist - ripple)
          if (w < 70) a += 0.22 * (1 - w / 70) * idle
        }
        // Pointer lens.
        const dx = x - pointer.x
        const dy = y - pointer.y
        const pd = Math.hypot(dx, dy)
        if (pd < 130) {
          const k = 1 - pd / 130
          x += (dx / (pd || 1)) * k * 10
          y += (dy / (pd || 1)) * k * 10
          a += 0.5 * k
        }
        ctx.globalAlpha = Math.min(0.9, a)
        ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6)
      }

      // Pass 2: the scan line and its wake.
      if (scanning && !still) {
        const g = ctx.createLinearGradient(scanX - 140, 0, scanX + 2, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(1, SIGNAL)
        ctx.globalAlpha = 0.16
        ctx.fillStyle = g
        ctx.fillRect(scanX - 140, 0, 142, height)
        ctx.globalAlpha = 0.9
        ctx.fillStyle = SIGNAL
        ctx.fillRect(scanX, 0, 1.5, height)
        ctx.fillStyle = SIGNAL
        for (const d of dots) {
          const w = scanX - d.gx
          if (w < 0 || w > 90) continue
          ctx.globalAlpha = 0.85 * (1 - w / 90)
          ctx.fillRect(d.gx - 1, d.gy - 1, 2, 2)
        }
      }

      // Pass 3: suspicious points: lit by the scan, then pulled into rings.
      const linkP = still ? 1 : easeOut((t - SCAN_END - 0.5) / 0.9)
      if (linkP > 0) {
        ctx.lineWidth = 1
        ctx.strokeStyle = RED
        for (const [a, b] of links) {
          const A = dots[a]
          const B = dots[b]
          const ax = A.fx + Math.sin(time * 0.8 + a) * 1.5
          const ay = A.fy + Math.cos(time * 0.7 + a) * 1.5
          const bx = B.fx + Math.sin(time * 0.8 + b) * 1.5
          const by = B.fy + Math.cos(time * 0.7 + b) * 1.5
          ctx.globalAlpha = 0.32 * linkP
          ctx.beginPath()
          ctx.moveTo(ax, ay)
          ctx.lineTo(ax + (bx - ax) * linkP, ay + (by - ay) * linkP)
          ctx.stroke()
        }
      }

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]
        if (!d.fraud) continue
        const lit = still || (t > SETTLE_END && scanX > d.gx)
        if (!lit) {
          if (t > SCAN_END - 0.4) {
            ctx.globalAlpha = 0.25
            ctx.fillStyle = GREY
            ctx.fillRect(d.gx - 0.8, d.gy - 0.8, 1.6, 1.6)
          }
          continue
        }
        const pull = still ? 1 : easeInOut((t - SCAN_END - d.delay * 0.6) / 1.0)
        const x = d.gx + (d.fx - d.gx) * pull + Math.sin(time * 0.8 + i) * 1.5 * pull
        const y = d.gy + (d.fy - d.gy) * pull + Math.cos(time * 0.7 + i) * 1.5 * pull
        const breathe = reduce ? 1 : 1 + 0.25 * Math.sin(time * 2 + i)
        ctx.fillStyle = RED
        ctx.globalAlpha = 0.14 * breathe
        ctx.beginPath()
        ctx.arc(x, y, 7, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.95
        ctx.beginPath()
        ctx.arc(x, y, 2.1, 0, Math.PI * 2)
        ctx.fill()
      }

      // Ring hubs: a thin gold orbit around each finished ring.
      if (linkP > 0) {
        ctx.strokeStyle = GOLD
        centres.forEach((c, k) => {
          const r = (width < 700 ? 34 : 82) + Math.sin(time * 0.9 + k) * 3
          ctx.globalAlpha = 0.28 * linkP
          ctx.setLineDash([2, 6])
          ctx.lineDashOffset = -time * 8
          ctx.beginPath()
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        })
      }

      ctx.globalAlpha = 1
      if (!(still && reduce)) frame = requestAnimationFrame(draw)
    }

    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      pointer.x = event.clientX - box.left
      pointer.y = event.clientY - box.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    build()
    frame = requestAnimationFrame(draw)
    const observer = new ResizeObserver(() => {
      build()
      if (still && reduce) draw(performance.now())
    })
    observer.observe(canvas)
    window.addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce, mode])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
