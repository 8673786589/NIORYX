import { Activity, Gauge, IndianRupee, RefreshCw, ShieldAlert } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AlertFeed } from '../features/dashboard/AlertFeed'
import { KpiCard } from '../features/dashboard/KpiCard'
import { RecentTransactions } from '../features/dashboard/RecentTransactions'
import { RiskHeatmap } from '../features/dashboard/RiskHeatmap'
import { RiskMix } from '../features/dashboard/RiskMix'
import { TrendChart } from '../features/dashboard/TrendChart'
import { FraudBreakdown } from '../features/dashboard/FraudBreakdown'
import {
  alertsFrom,
  amountBand,
  batchTrend,
  breakdown,
  dailyTrend,
  filterByRange,
  formatAmount,
  kpis,
  latestTime,
  ranges,
  relativeTime,
  riskHeatmap,
  riskMix,
  type RangeKey,
} from '../features/dashboard/metrics'
import { sourceInfo, type DataSourceKey } from '../features/data/dataSources'
import type { Transaction } from '../types/domain'
import { Badge, Button, Card, ErrorState, Skeleton, cn, focusRing } from '../ui'

/** Re-renders every `ms` so "updated 20s ago" stays current. */
function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(timer)
  }, [ms])
  return now
}

function DashboardSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading live dashboard</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i}><Skeleton width="50%" height={12} /><Skeleton className="mt-4" width="70%" height={32} /><Skeleton className="mt-3" width="40%" height={10} /></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><Skeleton height={220} /></Card>
        <Card><Skeleton height={220} /></Card>
      </div>
    </div>
  )
}

export function OverviewDashboard({
  source,
  transactions,
  total,
  loading,
  refreshing,
  error,
  updatedAt,
  onRefresh,
  onSelectTransaction,
  onNavigate,
}: {
  source: DataSourceKey
  transactions: Transaction[]
  /** Rows in the database / dataset (we hold the latest 100 or first 1,000). */
  total: number
  /** First load, no data yet. */
  loading: boolean
  /** A request is running (first load or background refresh). */
  refreshing: boolean
  error: string | null
  updatedAt: Date | null
  onRefresh: () => void
  onSelectTransaction: (t: Transaction) => void
  onNavigate: (page: string) => void
}) {
  const [range, setRange] = useState<RangeKey>('all')
  const now = useNow(10_000)

  const isLive = source === 'live'
  const info = sourceInfo(source)
  const currency = transactions[0]?.currency ?? 'INR'

  const view = useMemo(() => {
    // Datasets: a sample's simulated time barely changes, so time ranges,
    // daily trends and time-of-day heatmaps don't apply. They use row-order
    // batches and a fraud-by-category breakdown instead.
    const anchor = isLive ? now : latestTime(transactions)
    const inRange = isLive ? filterByRange(transactions, range, anchor) : transactions
    const heat = riskHeatmap(inRange)
    return {
      inRange,
      kpi: kpis(inRange),
      trend: isLive ? dailyTrend(inRange, range, anchor) : batchTrend(inRange),
      groups: breakdown(inRange, source === 'creditcard' ? (t) => amountBand(t.amount) : (t) => t.category),
      mix: riskMix(inRange),
      heat,
      alerts: alertsFrom(inRange),
      avgAmount: inRange.length ? inRange.reduce((s, t) => s + t.amount, 0) / inRange.length : 0,
    }
  }, [transactions, range, now, isLive, source])

  const partial = total > transactions.length

  return (
    <div className="flex flex-col gap-6 font-sans text-fg">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-display text-3xl font-semibold">Overview</h1>
          <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-3">
            {isLive ? (
              <>
                <Badge tone="signal">Live</Badge>
                <span>
                  {updatedAt ? `Updated ${relativeTime(updatedAt.getTime(), now)}` : 'Connecting…'}
                  {' · '}refreshes every 30s
                </span>
              </>
            ) : (
              <>
                <Badge tone="info">Research dataset</Badge>
                <span>{info.name} · fraud = dataset label</span>
              </>
            )}
            {transactions.length > 0 && (
              <span>
                {partial
                  ? `${isLive ? 'Latest' : 'First'} ${transactions.length.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} transactions`
                  : `${total.toLocaleString('en-IN')} transactions`}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLive && (
          <div role="group" aria-label="Time range" className="flex rounded-md border border-line bg-surface-1 p-1">
            {ranges.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={range === r.key}
                onClick={() => setRange(r.key)}
                className={cn(
                  'h-8 cursor-pointer rounded-sm border-0 px-3 text-sm transition-colors duration-(--duration-fast)',
                  range === r.key ? 'bg-surface-3 text-fg' : 'bg-transparent text-fg-3 hover:text-fg-2',
                  focusRing
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          )}
          <Button
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            icon={<RefreshCw size={14} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
        </div>
      </header>

      {loading ? (
        <DashboardSkeleton />
      ) : error && transactions.length === 0 ? (
        <ErrorState title={isLive ? 'Live feed unavailable' : `${info.label} dataset unavailable`} message={error} onRetry={onRefresh} />
      ) : (
        <>
          {error && (
            <p role="alert" className="m-0 rounded-md border border-danger/35 bg-danger/5 px-4 py-2 text-sm text-fg-2">
              Last refresh failed: {error} Showing the data from the previous successful load.
            </p>
          )}

          {/* KPIs */}
          <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Transactions"
              value={view.kpi.count}
              format={(n) => Math.round(n).toLocaleString('en-IN')}
              detail={!isLive ? 'In the loaded sample' : range === 'all' ? 'In the live feed' : `In the last ${ranges.find((r) => r.key === range)?.label}`}
              icon={Activity}
              glow="signal"
            />
            <KpiCard
              label="Flagged (high + critical)"
              value={view.kpi.flagged}
              format={(n) => Math.round(n).toLocaleString('en-IN')}
              detail={`${(view.kpi.flaggedShare * 100).toFixed(1)}% of transactions`}
              icon={ShieldAlert}
              glow={view.kpi.flagged > 0 ? 'critical' : 'none'}
            />
            {isLive ? (
              <KpiCard
                label="Average risk score"
                value={view.kpi.avgScore}
                format={(n) => n.toFixed(1)}
                detail="0 = no signals · 100 = maximum"
                icon={Gauge}
              />
            ) : (
              // Datasets have labels, not scores: show average size instead.
              <KpiCard
                label="Average amount"
                value={view.avgAmount}
                format={(n) => formatAmount(n, currency)}
                detail="Per transaction in this sample"
                icon={Gauge}
              />
            )}
            <KpiCard
              label="Transaction volume"
              value={view.kpi.volume}
              format={(n) => formatAmount(n, currency, true)}
              detail={`${formatAmount(view.kpi.flaggedVolume, currency, true)} ${isLive ? 'flagged' : 'labelled fraud'}`}
              icon={IndianRupee}
            />
          </section>

          {/* Trend + alerts */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <TrendChart points={view.trend} simulated={!isLive} />
            </div>
            <AlertFeed
              alerts={view.alerts}
              totalFlagged={view.kpi.flagged}
              now={now}
              onSelect={onSelectTransaction}
              onViewAll={() => onNavigate('Risk monitoring')}
            />
          </div>

          {/* Heatmap + mix */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              {isLive ? (
                <RiskHeatmap cells={view.heat.cells} max={view.heat.max} />
              ) : (
                <FraudBreakdown
                  title={source === 'creditcard' ? 'Fraud by amount band' : source === 'paysim' ? 'Fraud by payment type' : 'Fraud by category'}
                  subtitle="Where labelled fraud concentrates in this sample"
                  rows={view.groups}
                />
              )}
            </div>
            <RiskMix mix={view.mix} />
          </div>

          <RecentTransactions
            transactions={view.inRange}
            now={now}
            onSelect={onSelectTransaction}
            onViewAll={() => onNavigate('Transactions')}
          />
        </>
      )}
    </div>
  )
}
