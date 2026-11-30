import { Card } from '../../ui'
import type { BreakdownRow } from './metrics'

/** Where fraud concentrates: count and fraud rate per group. */
export function FraudBreakdown({ title, subtitle, rows }: { title: string; subtitle: string; rows: BreakdownRow[] }) {
  const maxRate = Math.max(0.0001, ...rows.map((r) => r.rate))

  return (
    <Card title={title} subtitle={subtitle}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] border-collapse text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="font-mono text-xs text-fg-3">
              <th scope="col" className="pb-2 font-normal">Group</th>
              <th scope="col" className="pb-2 text-right font-normal">Rows</th>
              <th scope="col" className="pb-2 text-right font-normal">Fraud</th>
              <th scope="col" className="w-2/5 pb-2 pl-4 font-normal">Fraud rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 10).map((r) => (
              <tr key={r.key} className="border-t border-line">
                <th scope="row" className="py-2 pr-3 font-normal text-fg">{r.key}</th>
                <td className="py-2 text-right font-mono text-fg-2 tabular-nums">{r.count.toLocaleString('en-IN')}</td>
                <td className={`py-2 text-right font-mono tabular-nums ${r.flagged ? 'text-risk-critical' : 'text-fg-3'}`}>{r.flagged.toLocaleString('en-IN')}</td>
                <td className="py-2 pl-4">
                  <div className="flex items-center gap-2">
                    <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-risk-critical" style={{ width: `${(r.rate / maxRate) * 100}%` }} />
                    </div>
                    <span className="w-14 text-right font-mono text-xs text-fg-2 tabular-nums">{(r.rate * 100).toFixed(r.rate > 0 && r.rate < 0.01 ? 2 : 1)}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
