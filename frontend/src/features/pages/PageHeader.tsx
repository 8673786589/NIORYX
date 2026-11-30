import type { ReactNode } from 'react'
import { sourceInfo, type DataSourceKey } from '../data/dataSources'
import { Badge } from '../../ui'

/** Shared page title row: title, one-line purpose, data-source badge, actions. */
export function PageHeader({
  title,
  description,
  source,
  actions,
}: {
  title: string
  description: string
  /** Shows which data the page is built from. Omit for account-only pages. */
  source?: DataSourceKey
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="m-0 font-display text-3xl font-semibold text-fg">{title}</h1>
        <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-fg-3">
          {source &&
            (source === 'live' ? <Badge tone="signal">Live</Badge> : <Badge tone="info">Research dataset</Badge>)}
          <span>
            {description}
            {source ? ` · ${sourceInfo(source).name}` : ''}
          </span>
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** Small labelled number used in page stat rows. */
export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'critical' | 'signal' }) {
  return (
    <div className="rounded-lg border border-line bg-surface-1 px-4 py-3">
      <dt className="text-xs text-fg-3">{label}</dt>
      <dd
        className={`m-0 font-display text-xl tabular-nums ${tone === 'critical' ? 'text-risk-critical' : tone === 'signal' ? 'text-signal' : 'text-fg'}`}
      >
        {value}
      </dd>
    </div>
  )
}
