import type { DataSourceKey } from '../features/data/dataSources'
import { kpis } from '../features/dashboard/metrics'
import { PageHeader, Stat } from '../features/pages/PageHeader'
import { TransactionList } from '../features/pages/TransactionList'
import type { Transaction } from '../types/domain'

/** Every transaction in the active source: search, filter, sort, export. */
export function TransactionsPage({
  source,
  transactions,
  total,
  onSelectTransaction,
}: {
  source: DataSourceKey
  transactions: Transaction[]
  total: number
  onSelectTransaction: (t: Transaction) => void
}) {
  const k = kpis(transactions)

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="Transactions" description="Search, filter and open any transaction" source={source} />

      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Loaded" value={transactions.length.toLocaleString('en-IN')} />
        <Stat label="In source" value={total.toLocaleString('en-IN')} />
        <Stat label={source === 'live' ? 'Flagged' : 'Labelled fraud'} value={k.flagged.toLocaleString('en-IN')} tone={k.flagged ? 'critical' : undefined} />
        <Stat label="Share flagged" value={`${(k.flaggedShare * 100).toFixed(1)}%`} />
      </dl>

      <TransactionList
        transactions={transactions}
        onSelect={onSelectTransaction}
        caption="Transactions"
        exportName={`nioryx-${source}-transactions.csv`}
      />
    </div>
  )
}
