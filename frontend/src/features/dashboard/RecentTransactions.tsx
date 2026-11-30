import type { Transaction } from '../../types/domain'
import { Button, Card, RiskBadge, Table, TBody, Td, Th, THead, Tr, cn, focusRing } from '../../ui'
import { formatAmount, relativeTime, timeOf } from './metrics'

/** Latest transactions. The ID is a button that opens the details drawer. */
export function RecentTransactions({
  transactions,
  now,
  onSelect,
  onViewAll,
  title = 'Recent transactions',
  subtitle = 'Select an ID to see why it was scored',
}: {
  title?: string
  subtitle?: string
  transactions: Transaction[]
  now: number
  onSelect: (t: Transaction) => void
  onViewAll: () => void
}) {
  const latest = [...transactions].sort((a, b) => (timeOf(b) || 0) - (timeOf(a) || 0)).slice(0, 8)

  return (
    <Card
      title={title}
      subtitle={subtitle}
      actions={<Button size="sm" variant="ghost" onClick={onViewAll}>All transactions</Button>}
    >
      <Table caption="Most recent transactions">
        <THead>
          <tr>
            <Th>ID</Th>
            <Th>Merchant</Th>
            <Th className="max-md:hidden">Location</Th>
            <Th className="text-right">Amount</Th>
            <Th className="text-right">Score</Th>
            <Th>Risk</Th>
            <Th className="max-sm:hidden">When</Th>
          </tr>
        </THead>
        <TBody>
          {latest.map((t) => (
            <Tr key={t.id}>
              <Td>
                <button
                  type="button"
                  onClick={() => onSelect(t)}
                  className={cn('cursor-pointer rounded-sm border-0 bg-transparent p-0 font-mono text-sm text-signal hover:underline', focusRing)}
                >
                  {t.id}
                </button>
              </Td>
              <Td className="max-w-48 truncate text-fg">{t.merchant}</Td>
              <Td className="max-md:hidden">{t.location}</Td>
              <Td numeric>{formatAmount(t.amount, t.currency)}</Td>
              <Td numeric>{t.score}</Td>
              <Td><RiskBadge level={t.risk} /></Td>
              <Td className="font-mono text-xs whitespace-nowrap max-sm:hidden">{t.source === 'dataset' ? t.time : relativeTime(timeOf(t), now)}</Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </Card>
  )
}
