import type { Risk } from '../../types/domain'
import { Card, RiskBadge } from '../../ui'
import { riskLevels } from './metrics'

const bar: Record<Risk, string> = {
  Low: 'bg-risk-low',
  Medium: 'bg-risk-medium',
  High: 'bg-risk-high',
  Critical: 'bg-risk-critical',
}

/** Share of transactions at each risk level (one stacked bar + counts). */
export function RiskMix({ mix }: { mix: Record<Risk, number> }) {
  const total = riskLevels.reduce((sum, level) => sum + mix[level], 0)
  const pct = (n: number) => (total ? (n / total) * 100 : 0)

  return (
    <Card title="Risk distribution" subtitle={`${total} transactions by risk level`}>
      <div aria-hidden="true" className="mb-5 flex h-3 overflow-hidden rounded-full bg-surface-2">
        {riskLevels.map((level) =>
          mix[level] ? (
            <span key={level} className={bar[level]} style={{ width: `${pct(mix[level])}%` }} />
          ) : null
        )}
      </div>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {riskLevels.map((level) => (
          <li key={level} className="flex items-center justify-between gap-3">
            <RiskBadge level={level} />
            <span className="font-mono text-sm text-fg tabular-nums">
              {mix[level]}
              <span className="ml-2 text-fg-3">{pct(mix[level]).toFixed(0)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
