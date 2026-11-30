import { Card } from '../../ui'
import { heatBuckets, heatDays, levelForScore, type HeatCell } from './metrics'

const riskColor = {
  Low: 'var(--color-risk-low)',
  Medium: 'var(--color-risk-medium)',
  High: 'var(--color-risk-high)',
  Critical: 'var(--color-risk-critical)',
} as const

/**
 * When does risky activity happen? Rows = weekday, columns = 3-hour block.
 * Color = average risk level; strength = how many transactions.
 * Built as a real <table>, so screen readers can read every cell.
 */
export function RiskHeatmap({ cells, max }: { cells: HeatCell[][]; max: number }) {
  return (
    <Card title="Risk heatmap" subtitle="Weekday × time of day. Color: average risk · strength: volume">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] border-separate border-spacing-1 text-xs">
          <caption className="sr-only">Transactions by weekday and 3-hour block, with average risk</caption>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Day</span></th>
              {heatBuckets.map((b) => (
                <th key={b} scope="col" className="font-mono font-normal text-fg-3">{b}:00</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((row, r) => (
              <tr key={heatDays[r]}>
                <th scope="row" className="pr-2 text-left font-mono font-normal text-fg-3">{heatDays[r]}</th>
                {row.map((cell, c) => {
                  const level = levelForScore(cell.avgScore)
                  const strength = cell.count ? 25 + 75 * (cell.count / max) : 0
                  const text = cell.count
                    ? `${cell.count} transaction${cell.count > 1 ? 's' : ''}, average risk ${Math.round(cell.avgScore)} (${level})`
                    : 'No transactions'
                  return (
                    <td key={c} className="p-0">
                      <div
                        title={`${heatDays[r]} ${heatBuckets[c]}:00 · ${text}`}
                        className="flex h-9 items-center justify-center rounded-sm font-mono text-fg tabular-nums"
                        style={{
                          background: cell.count
                            ? `color-mix(in srgb, ${riskColor[level]} ${strength}%, var(--color-surface-2))`
                            : 'var(--color-surface-2)',
                          color: cell.count && strength > 60 ? 'var(--color-on-accent)' : undefined,
                        }}
                      >
                        <span aria-hidden="true">{cell.count || ''}</span>
                        <span className="sr-only">{text}</span>
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-fg-3">
        {(Object.keys(riskColor) as Array<keyof typeof riskColor>).map((level) => (
          <span key={level} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: riskColor[level] }} />
            {level}
          </span>
        ))}
      </div>
    </Card>
  )
}
