import { motion } from 'framer-motion'
import { Activity, Coins, ScanSearch, ShieldAlert, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { compact, usePaySimSummary } from '../data/paysimSummary'
import type { Transaction } from '../../types/domain'
import { Badge, Card, ErrorState, Skeleton } from '../../ui'
import { AlertFeed } from './AlertFeed'
import { FraudBreakdown } from './FraudBreakdown'
import { KpiCard } from './KpiCard'
import { PaySimHours, PaySimPulse } from './PaySimCharts'
import { RecentTransactions } from './RecentTransactions'

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')
const pct = (part: number, whole: number, digits = 1) => (whole ? `${((part / whole) * 100).toFixed(digits)}%` : '0%')

/** Sections rise in one after another (instant with reduced motion). */
function Reveal({ i, children, className }: { i: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.06 * i, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Overview for the PaySim source, built from ALL 6,362,620 rows
 * (backend summary). Clearly labelled as a research dataset, never "live".
 */
export function PaySimOverview({
  onSelectTransaction,
  onNavigate,
}: {
  onSelectTransaction: (t: Transaction) => void
  onNavigate: (page: string) => void
}) {
  const { data: s, error, loading, retry } = usePaySimSummary()

  return (
    <div className="flex flex-col gap-6 font-sans text-fg">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 font-display text-3xl font-semibold">Overview</h1>
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-3">
          <Badge tone="info">Research dataset · full file</Badge>
          <span>PaySim · fraud = dataset label · amounts have no currency</span>
          {s && <span>All {fmt(s.rows)} transactions · {Math.ceil(s.steps / 24)} simulated days</span>}
        </p>
      </header>

      {loading ? (
        <div role="status" className="flex flex-col gap-4">
          <span className="sr-only">Loading the full PaySim summary</span>
          <Skeleton height={120} />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={120} />)}
          </div>
          <Skeleton height={280} />
        </div>
      ) : error || !s ? (
        <ErrorState title="PaySim summary unavailable" message={error ?? 'No data.'} onRetry={retry} />
      ) : (
        <>
          {/* The headline finding, straight from the data. */}
          <Reveal i={0}>
            <Card glow="critical" className="relative overflow-hidden">
              <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-risk-critical/10 blur-3xl" />
              <div className="relative flex flex-wrap items-center gap-6">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-risk-critical/40 bg-risk-critical/10">
                  <Sparkles size={22} aria-hidden="true" className="text-risk-critical" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="m-0 font-mono text-xs tracking-[0.2em] text-risk-critical uppercase">Hidden pattern revealed</p>
                  <p className="m-0 font-display text-xl font-medium text-fg sm:text-2xl">
                    {fmt(s.emptied_accounts)} transfers drained the sender’s entire balance to zero.{' '}
                    <span className="text-risk-critical">
                      {s.emptied_accounts_fraud === s.emptied_accounts ? `Every one was fraud.` : `${fmt(s.emptied_accounts_fraud)} were fraud.`}
                    </span>
                  </p>
                  <p className="m-0 text-sm text-fg-3">
                    That single pattern explains {pct(s.emptied_accounts_fraud, s.fraud)} of all {fmt(s.fraud)} fraud cases in {fmt(s.rows)} transactions.
                    The dataset’s own rule flagged only {fmt(s.flagged)}.
                  </p>
                </div>
              </div>
            </Card>
          </Reveal>

          <Reveal i={1}>
            <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard label="Transactions" value={s.rows} format={fmt} detail="Every row of the PaySim file" icon={Activity} glow="signal" />
              <KpiCard
                label="Labelled fraud"
                value={s.fraud}
                format={fmt}
                detail={`${pct(s.fraud, s.rows, 2)} · about 1 in ${fmt(s.rows / Math.max(1, s.fraud))}`}
                icon={ShieldAlert}
                glow="critical"
              />
              <KpiCard
                label="Value moved"
                value={s.amount}
                format={compact}
                detail={`${compact(s.fraud_amount)} of it fraud (${pct(s.fraud_amount, s.amount, 2)})`}
                icon={Coins}
              />
              <KpiCard
                label="Caught by the old rule"
                value={s.flagged}
                format={fmt}
                detail={`${pct(s.flagged, s.fraud, 2)} of fraud · the gap NIORYX closes`}
                icon={ScanSearch}
              />
            </section>
          </Reveal>

          <Reveal i={2}>
            <PaySimPulse steps={s.by_step} />
          </Reveal>

          <div className="grid gap-4 lg:grid-cols-2">
            <Reveal i={3} className="min-w-0">
              <FraudBreakdown
                title="Fraud by payment type"
                subtitle="Fraud only ever appears in TRANSFER and CASH_OUT"
                rows={s.by_type.map((t) => ({ key: t.type, count: t.count, flagged: t.fraud, rate: t.count ? t.fraud / t.count : 0 }))}
              />
            </Reveal>
            <Reveal i={4} className="min-w-0">
              <FraudBreakdown
                title="Fraud by amount"
                subtitle="The bigger the transfer, the likelier it is fraud"
                rows={s.amount_bands.map((b) => ({ key: b.band, count: b.count, flagged: b.fraud, rate: b.count ? b.fraud / b.count : 0 }))}
              />
            </Reveal>
          </div>

          <Reveal i={5}>
            <PaySimHours hours={s.by_hour} />
          </Reveal>

          <div className="grid gap-4 lg:grid-cols-3">
            <Reveal i={6} className="min-w-0 lg:col-span-2">
              <RecentTransactions
                title="Final hours of the dataset"
                subtitle={`Last rows in the file (from hour ${Math.min(...s.latestRows.map((t) => Number(t.time.match(/\d+/)?.[0] ?? 0)))}). Honest traffic has stopped; fraud has not.`}
                transactions={s.latestRows}
                now={0}
                onSelect={onSelectTransaction}
                onViewAll={() => onNavigate('Transactions')}
              />
            </Reveal>
            <Reveal i={7} className="min-w-0">
              <AlertFeed
                title="Largest fraud cases"
                subtitle="Biggest labelled-fraud transfers in the whole file"
                alerts={s.topFraud.slice(0, 6)}
                totalFlagged={s.fraud}
                now={0}
                onSelect={onSelectTransaction}
                onViewAll={() => onNavigate('Risk monitoring')}
              />
            </Reveal>
          </div>
        </>
      )}
    </div>
  )
}
