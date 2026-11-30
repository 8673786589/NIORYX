import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { PaySimSummary } from '../data/paysimSummary'
import { Card, cn, focusRing } from '../../ui'

const W = 1000
const fmt = (n: number) => n.toLocaleString('en-IN')
// PaySim: step 1 = first simulated hour. Hour of day = step % 24.
const stepLabel = (step: number) => `Day ${Math.floor(step / 24) + 1} · ${String(step % 24).padStart(2, '0')}:00`

/**
 * Every simulated hour of PaySim (743 points) in two lanes that share the
 * time axis but NOT the vertical scale: transactions on top, fraud below.
 * (One shared scale would flatten fraud to an invisible line.)
 */
export function PaySimPulse({ steps }: { steps: PaySimSummary['by_step'] }) {
  const [active, setActive] = useState<number | null>(null)
  const n = steps.length
  const index = active ?? n - 1
  const maxCount = Math.max(1, ...steps.map((s) => s.count))
  const maxFraud = Math.max(1, ...steps.map((s) => s.fraud))
  const x = (i: number) => (n <= 1 ? 0 : (i * W) / (n - 1))

  const lane = (h: number, value: (s: (typeof steps)[number]) => number, max: number) => {
    const line = steps.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${(h - (value(s) / max) * (h - 4)).toFixed(1)}`).join(' ')
    return { line, area: `${line} L${W},${h} L0,${h} Z` }
  }
  const top = lane(120, (s) => s.count, maxCount)
  const bottom = lane(60, (s) => s.fraud, maxFraud)

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    setActive(Math.max(0, Math.min(n - 1, Math.round(((event.clientX - box.left) / box.width) * (n - 1)))))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const jump = event.shiftKey ? 24 : 1
    setActive(Math.max(0, Math.min(n - 1, index + (event.key === 'ArrowRight' ? jump : -jump))))
  }

  const cur = steps[index]
  const markerLeft = `${(x(index) / W) * 100}%`
  const days = Math.ceil((steps[n - 1]?.step ?? 0) / 24)

  return (
    <Card
      title="Transaction pulse · every hour"
      subtitle={`${n} simulated hours (${days} days). Top: transactions. Bottom: labelled fraud, on its own scale.`}
    >
      <p className="m-0 mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-sm" aria-live="polite">
        <span className="text-fg">{cur && stepLabel(cur.step)}</span>
        <span className="text-signal">{cur && fmt(cur.count)} transactions</span>
        <span className="text-risk-critical">{cur && fmt(cur.fraud)} fraud</span>
        {cur && cur.count > 0 && <span className="text-fg-3">{((cur.fraud / cur.count) * 100).toFixed(2)}% rate</span>}
      </p>

      <div
        role="img"
        aria-label={`Hourly chart of ${n} hours. Use left and right arrows to read an hour, Shift plus arrow to jump a day.`}
        tabIndex={0}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        className={cn('relative flex touch-none flex-col gap-2 rounded-sm', focusRing)}
      >
        <div className="relative h-36">
          <svg viewBox={`0 0 ${W} 120`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="pulse-top" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--color-signal)" stopOpacity="0.35" />
                <stop offset="1" stopColor="var(--color-signal)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={top.area} fill="url(#pulse-top)" />
            <path d={top.line} className="fill-none stroke-signal" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="pointer-events-none absolute top-0 left-0 font-mono text-[11px] text-fg-3">{fmt(maxCount)}/h</span>
        </div>
        <div className="relative h-16 border-t border-line">
          <svg viewBox={`0 0 ${W} 60`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d={bottom.area} className="fill-risk-critical/25" />
            <path d={bottom.line} className="fill-none stroke-risk-critical" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="pointer-events-none absolute top-1 left-0 font-mono text-[11px] text-fg-3">{fmt(maxFraud)} fraud/h</span>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-fg-3/60" style={{ left: markerLeft }} />
      </div>

      <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-xs text-fg-3">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <span key={f}>Day {Math.max(1, Math.round(f * days))}</span>
        ))}
      </div>
    </Card>
  )
}

/** Fraud rate by hour of day: volume sleeps at night, fraud does not. */
export function PaySimHours({ hours }: { hours: PaySimSummary['by_hour'] }) {
  const maxCount = Math.max(1, ...hours.map((h) => h.count))
  const rates = hours.map((h) => (h.count ? h.fraud / h.count : 0))
  const maxRate = Math.max(0.0001, ...rates)
  const peak = rates.indexOf(maxRate)

  return (
    <Card
      title="When fraud strikes"
      subtitle={`Fraud rate peaks at ${String(peak).padStart(2, '0')}:00 (${(maxRate * 100).toFixed(1)}%), while honest traffic is asleep`}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-separate border-spacing-[3px] text-xs">
          <caption className="sr-only">Transactions and fraud rate per hour of day</caption>
          <tbody>
            <tr>
              <th scope="row" className="pr-2 text-left font-mono font-normal whitespace-nowrap text-fg-3">Volume</th>
              {hours.map((h) => (
                <td
                  key={h.hour}
                  title={`${String(h.hour).padStart(2, '0')}:00 · ${fmt(h.count)} transactions`}
                  className="h-9 rounded-sm bg-signal p-0"
                  style={{ opacity: 0.08 + 0.92 * (h.count / maxCount) }}
                >
                  <span className="sr-only">{h.hour}:00 {fmt(h.count)} transactions</span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="pr-2 text-left font-mono font-normal whitespace-nowrap text-fg-3">Fraud rate</th>
              {hours.map((h, i) => (
                <td
                  key={h.hour}
                  title={`${String(h.hour).padStart(2, '0')}:00 · ${(rates[i] * 100).toFixed(2)}% fraud (${fmt(h.fraud)})`}
                  className="h-9 rounded-sm bg-risk-critical p-0"
                  style={{ opacity: 0.08 + 0.92 * (rates[i] / maxRate) }}
                >
                  <span className="sr-only">{(rates[i] * 100).toFixed(2)}% fraud</span>
                </td>
              ))}
            </tr>
            <tr aria-hidden="true">
              <td />
              {hours.map((h) => (
                <td key={h.hour} className="pt-1 text-center font-mono text-[10px] text-fg-3">{h.hour % 3 === 0 ? String(h.hour).padStart(2, '0') : ''}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}
