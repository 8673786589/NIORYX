import { ArrowRight } from 'lucide-react'
import type { Transaction } from '../../types/domain'
import { Badge, Button, Card, RiskBadge, cn, focusRing } from '../../ui'
import { alertsFrom, formatAmount, kpis } from '../dashboard/metrics'
import { sourceInfo, type DataSourceKey } from './dataSources'

/**
 * Shows the active data source inside any module, so live data and the
 * research datasets are visible everywhere, not only in Dataset Intelligence.
 */
export function ActiveDataPanel({
  source,
  transactions,
  total,
  module,
  onSelect,
  onNavigate,
}: {
  source: DataSourceKey
  transactions: Transaction[]
  total: number
  /** Name of the page it is shown on. */
  module: string
  onSelect: (t: Transaction) => void
  onNavigate: (page: string) => void
}) {
  const info = sourceInfo(source)
  const k = kpis(transactions)
  const top = alertsFrom(transactions, 5)
  const currency = transactions[0]?.currency ?? 'INR'
  const live = source === 'live'

  return (
    <Card
      className="nx-ds mb-6 font-sans"
      title={`${module} · ${info.label} data`}
      subtitle={`${info.name}: ${transactions.length.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} rows loaded`}
      actions={
        <>
          {live ? <Badge tone="signal">Live</Badge> : <Badge tone="info">Research dataset</Badge>}
          <Button size="sm" variant="ghost" onClick={() => onNavigate('Overview')} icon={<ArrowRight size={14} aria-hidden="true" />}>
            Full dashboard
          </Button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <dl className="m-0 grid grid-cols-3 gap-3 lg:grid-cols-1">
          <div>
            <dt className="text-xs text-fg-3">Transactions</dt>
            <dd className="m-0 font-display text-xl text-fg tabular-nums">{k.count.toLocaleString('en-IN')}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-3">{live ? 'Flagged' : 'Labelled fraud'}</dt>
            <dd className={cn('m-0 font-display text-xl tabular-nums', k.flagged ? 'text-risk-critical' : 'text-fg')}>
              {k.flagged.toLocaleString('en-IN')} <span className="text-sm text-fg-3">({(k.flaggedShare * 100).toFixed(1)}%)</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fg-3">Volume</dt>
            <dd className="m-0 font-display text-xl text-fg tabular-nums">{formatAmount(k.volume, currency, true)}</dd>
          </div>
        </dl>

        <div>
          <p className="m-0 mb-2 text-xs text-fg-3">{live ? 'Highest-risk transactions' : 'Fraud-labelled transactions'}</p>
          {top.length === 0 ? (
            <p className="m-0 text-sm text-fg-3">
              None in this data. {live ? 'Nothing scored High or Critical.' : 'No row is labelled as fraud.'}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {top.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(t)}
                    className={cn('flex w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent p-2 text-left hover:bg-surface-2', focusRing)}
                  >
                    <RiskBadge level={t.risk} />
                    <span className="min-w-0 flex-1 truncate font-mono text-sm text-signal">{t.id}</span>
                    <span className="hidden min-w-0 truncate text-sm text-fg-2 sm:block">{t.merchant}</span>
                    <span className="font-mono text-sm text-fg tabular-nums">{formatAmount(t.amount, t.currency)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}
