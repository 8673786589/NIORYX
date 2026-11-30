import { useMemo } from 'react'
import { FraudBreakdown } from '../features/dashboard/FraudBreakdown'
import { RiskMix } from '../features/dashboard/RiskMix'
import { breakdown, formatAmount, kpis, levelForScore, reasonFrequency, riskMix, scoreHistogram } from '../features/dashboard/metrics'
import type { DataSourceKey } from '../features/data/dataSources'
import { PageHeader, Stat } from '../features/pages/PageHeader'
import { TransactionList } from '../features/pages/TransactionList'
import type { Transaction } from '../types/domain'
import { Card, EmptyState } from '../ui'

/*
 * The analysis modules. Each one is a different lens on the SAME active
 * data (live or a research dataset); nothing here is illustrative.
 */

type ModuleProps = {
  source: DataSourceKey
  transactions: Transaction[]
  onSelectTransaction: (t: Transaction) => void
}

const flaggedWord = (source: DataSourceKey) => (source === 'live' ? 'Flagged' : 'Labelled fraud')

/** Risk monitoring: the alert queue (High + Critical). */
export function RiskMonitoringPage({ source, transactions, onSelectTransaction }: ModuleProps) {
  const mix = riskMix(transactions)
  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="Risk monitoring" description="Every high and critical transaction, newest first" source={source} />
      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Critical" value={mix.Critical} tone={mix.Critical ? 'critical' : undefined} />
        <Stat label="High" value={mix.High} />
        <Stat label="Medium" value={mix.Medium} />
        <Stat label="Low" value={mix.Low} />
      </dl>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Card title="Alert queue" subtitle="High and critical risk only">
            <TransactionList
              transactions={transactions}
              levels={['Critical', 'High']}
              onSelect={onSelectTransaction}
              caption="High and critical risk transactions"
              exportName={`nioryx-${source}-alerts.csv`}
            />
          </Card>
        </div>
        <RiskMix mix={mix} />
      </div>
    </div>
  )
}

/** Fraud intelligence: which signals fire, and where fraud concentrates. */
export function FraudIntelligencePage({ source, transactions }: ModuleProps) {
  const reasons = useMemo(() => reasonFrequency(transactions), [transactions])
  const groups = useMemo(() => breakdown(transactions, (t) => t.category), [transactions])
  const k = kpis(transactions)

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="Fraud intelligence" description="Which risk signals fire most, and where fraud concentrates" source={source} />
      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Transactions" value={k.count.toLocaleString('en-IN')} />
        <Stat label={flaggedWord(source)} value={k.flagged} tone={k.flagged ? 'critical' : undefined} />
        <Stat label="Distinct signals" value={reasons.length} />
        <Stat label="Groups" value={groups.length} />
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Signals" subtitle="How often each reason appears, and how many were flagged">
          {reasons.length === 0 ? (
            <EmptyState title="No signals recorded" description="These transactions carry no risk reasons." />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {reasons.slice(0, 12).map((r) => (
                <li key={r.reason} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 text-fg">{r.reason}</span>
                    <span className="shrink-0 font-mono text-xs text-fg-3 tabular-nums">
                      {r.count} · <span className={r.flagged ? 'text-risk-critical' : ''}>{r.flagged} flagged</span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-signal" style={{ width: `${(r.count / reasons[0].count) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <FraudBreakdown title="Fraud by category" subtitle="Payment type / category from the data" rows={groups} />
      </div>
    </div>
  )
}

/** Global activity: where transactions and fraud happen. */
export function GlobalActivityPage({ source, transactions }: ModuleProps) {
  const places = useMemo(() => breakdown(transactions, (t) => t.location), [transactions])
  const currency = transactions[0]?.currency ?? 'INR'
  const volumeByPlace = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of transactions) m.set(t.location, (m.get(t.location) ?? 0) + t.amount)
    return m
  }, [transactions])
  const maxVolume = Math.max(1, ...volumeByPlace.values())

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader
        title="Global activity"
        description={source === 'live' ? 'Activity and risk by location' : 'Activity and fraud by the dataset’s location field'}
        source={source}
      />
      {source === 'creditcard' && (
        <p className="m-0 rounded-md border border-line bg-surface-1 px-4 py-3 text-sm text-fg-3">
          The Credit Card dataset is anonymised, so it has no locations. Switch to Live, PaySim or BankSim in the top bar.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Volume by location" subtitle="Largest first">
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {[...volumeByPlace.entries()]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 12)
              .map(([place, volume]) => (
                <li key={place} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-fg">{place}</span>
                    <span className="shrink-0 font-mono text-xs text-fg-2 tabular-nums">{formatAmount(volume, currency, true)}</span>
                  </div>
                  <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-gold" style={{ width: `${(volume / maxVolume) * 100}%` }} />
                  </div>
                </li>
              ))}
          </ul>
        </Card>
        <FraudBreakdown title="Risk by location" subtitle={`${flaggedWord(source)} share per location`} rows={places} />
      </div>
    </div>
  )
}

/** AI intelligence: how the risk engine scores (explainability). */
export function AiIntelligencePage({ source, transactions }: ModuleProps) {
  const bins = useMemo(() => scoreHistogram(transactions), [transactions])
  const reasons = useMemo(() => reasonFrequency(transactions).slice(0, 6), [transactions])
  const max = Math.max(1, ...bins.map((b) => b.count))
  const live = source === 'live'

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="AI intelligence" description="How risk is decided, so every score can be explained" source={source} />
      <Card
        title={live ? 'Risk engine: score distribution' : 'Dataset labels'}
        subtitle={
          live
            ? 'NIORYX scores each transaction 0–100 with explainable rules; bands map to Low / Medium / High / Critical'
            : 'Research datasets carry a ground-truth label instead of a score: fraud = 100, not fraud = 0'
        }
      >
        <div className="flex h-48 items-end gap-1.5" role="img" aria-label={`Score distribution: ${bins.map((b) => `${b.from}-${b.to}: ${b.count}`).join(', ')}`}>
          {bins.map((b) => {
            const level = levelForScore(b.from)
            const color = { Low: 'bg-risk-low', Medium: 'bg-risk-medium', High: 'bg-risk-high', Critical: 'bg-risk-critical' }[level]
            return (
              <div key={b.from} className="flex h-full flex-1 flex-col justify-end gap-1">
                <span className="text-center font-mono text-xs text-fg-3 tabular-nums">{b.count || ''}</span>
                <div className={`${color} min-h-px rounded-t-sm`} style={{ height: `${(b.count / max) * 100}%` }} />
              </div>
            )
          })}
        </div>
        <div aria-hidden="true" className="mt-2 flex gap-1.5 font-mono text-xs text-fg-3">
          {bins.map((b) => (
            <span key={b.from} className="flex-1 text-center">{b.from}</span>
          ))}
        </div>
      </Card>
      <Card title="What drives the scores" subtitle="Most frequent reasons the engine (or dataset) records">
        {reasons.length === 0 ? (
          <p className="m-0 text-sm text-fg-3">No reasons recorded in this data.</p>
        ) : (
          <ol className="m-0 flex flex-col gap-2 pl-5 text-sm text-fg-2">
            {reasons.map((r) => (
              <li key={r.reason}>
                <span className="text-fg">{r.reason}</span>{' '}
                <span className="font-mono text-xs text-fg-3">· {r.count} transactions</span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  )
}
