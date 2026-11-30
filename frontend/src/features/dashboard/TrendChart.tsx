import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Card, EmptyState, cn, focusRing } from '../../ui'
import type { TrendPoint } from './metrics'

const W = 600
const H = 180
const TOP = 10

/**
 * Daily transactions vs flagged (High + Critical), drawn with plain SVG
 * (no chart library). Hover, or focus it and use ← →, to read a day.
 */
export function TrendChart({ points, simulated = false }: { points: TrendPoint[]; simulated?: boolean }) {
  const [active, setActive] = useState<number | null>(null)
  const n = points.length
  const index = active ?? n - 1
  const max = Math.max(1, ...points.map((p) => p.total))
  const hasData = points.some((p) => p.total > 0)

  const x = (i: number) => (n <= 1 ? W / 2 : (i * W) / (n - 1))
  const y = (v: number) => H - (v / max) * (H - TOP)
  const line = (key: 'total' | 'flagged') =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p[key])}`).join(' ')
  const area = (key: 'total' | 'flagged') => `${line(key)} L${x(n - 1)},${H} L${x(0)},${H} Z`

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - box.left) / box.width
    setActive(Math.max(0, Math.min(n - 1, Math.round(ratio * (n - 1)))))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = index + (event.key === 'ArrowRight' ? 1 : -1)
    setActive(Math.max(0, Math.min(n - 1, next)))
  }

  const current = points[index]

  return (
    <Card
      title="Fraud trend"
      subtitle={simulated ? 'Labelled fraud per batch of rows, in dataset order' : 'Transactions over time, and how many were flagged'}
      actions={
        <div className="flex items-center gap-4 text-xs text-fg-3">
          <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-signal" />All</span>
          <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-risk-critical" />Flagged</span>
        </div>
      }
    >
      {!hasData ? (
        <EmptyState title="No transactions in this period" description="Choose a longer time range above." />
      ) : (
        <>
          {/* Read-out of the highlighted day. */}
          <p className="m-0 mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-sm" aria-live="polite">
            <span className="text-fg">{current?.label}</span>
            <span className="text-signal">{current?.total} transactions</span>
            <span className="text-risk-critical">{current?.flagged} flagged</span>
          </p>

          <div
            role="img"
            aria-label={`Trend chart, ${n} points. Use left and right arrow keys to read each point.`}
            tabIndex={0}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setActive(null)}
            onKeyDown={onKeyDown}
            className={cn('relative h-44 w-full touch-none rounded-sm', focusRing)}
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <line key={f} x1={0} x2={W} y1={y(max * f)} y2={y(max * f)} className="stroke-line" vectorEffect="non-scaling-stroke" />
              ))}
              <path d={area('total')} className="fill-signal/10" />
              <path d={line('total')} className="fill-none stroke-signal" strokeWidth={1.75} vectorEffect="non-scaling-stroke" />
              <path d={area('flagged')} className="fill-risk-critical/15" />
              <path d={line('flagged')} className="fill-none stroke-risk-critical" strokeWidth={1.75} vectorEffect="non-scaling-stroke" />
            </svg>

            {/* Marker + dots in HTML so they stay round at any width. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-line-strong" style={{ left: `${(x(index) / W) * 100}%` }} />
            {current && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal shadow-glow-signal" style={{ left: `${(x(index) / W) * 100}%`, top: `${(y(current.total) / H) * 100}%` }} />
                <span aria-hidden="true" className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-risk-critical" style={{ left: `${(x(index) / W) * 100}%`, top: `${(y(current.flagged) / H) * 100}%` }} />
              </>
            )}
            <span className="pointer-events-none absolute top-0 left-0 font-mono text-xs text-fg-3">{max}</span>
          </div>

          <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-xs text-fg-3">
            <span>{points[0]?.label}</span>
            {n > 2 && <span>{points[Math.floor((n - 1) / 2)]?.label}</span>}
            <span>{points[n - 1]?.label}</span>
          </div>

          <table className="sr-only">
            <caption>Transactions and flagged transactions over time</caption>
            <thead><tr><th>Time</th><th>Transactions</th><th>Flagged</th></tr></thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.day}><td>{p.label}</td><td>{p.total}</td><td>{p.flagged}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  )
}
