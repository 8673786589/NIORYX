import { ShieldCheck } from 'lucide-react'
import type { Transaction } from '../../types/domain'
import { Button, Card, EmptyState, RiskBadge, cn, focusRing } from '../../ui'
import { formatAmount, relativeTime, timeOf } from './metrics'

/** Newest High/Critical transactions. Click one to open its details. */
export function AlertFeed({
  alerts,
  totalFlagged,
  now,
  onSelect,
  onViewAll,
  title = 'Alert feed',
  subtitle = 'Newest high and critical risk transactions',
}: {
  title?: string
  subtitle?: string
  alerts: Transaction[]
  totalFlagged: number
  now: number
  onSelect: (t: Transaction) => void
  onViewAll: () => void
}) {
  return (
    <Card
      title={title}
      subtitle={subtitle}
      glow={alerts.some((a) => a.risk === 'Critical') ? 'critical' : 'none'}
      actions={totalFlagged > alerts.length ? <Button size="sm" variant="ghost" onClick={onViewAll}>View all {totalFlagged.toLocaleString('en-IN')}</Button> : undefined}
      className="flex flex-col"
    >
      {alerts.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck size={28} />}
          title="No high-risk transactions"
          description="Nothing scored High or Critical in this period."
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {alerts.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onSelect(t)}
                className={cn(
                  'flex w-full cursor-pointer flex-col gap-1.5 rounded-md border-0 bg-transparent p-3 text-left',
                  'transition-colors duration-(--duration-fast) hover:bg-surface-2',
                  focusRing
                )}
              >
                <span className="flex items-center justify-between gap-3">
                  <RiskBadge level={t.risk} />
                  <span className="font-mono text-xs text-fg-3">{t.source === 'dataset' ? t.time : relativeTime(timeOf(t), now)}</span>
                </span>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-base text-fg">{t.merchant}</span>
                  <span className="font-mono text-base text-fg tabular-nums">{formatAmount(t.amount, t.currency)}</span>
                </span>
                <span className="truncate text-xs text-fg-3">
                  {t.reasons?.[0] ?? 'No reason recorded'} · {t.location}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
