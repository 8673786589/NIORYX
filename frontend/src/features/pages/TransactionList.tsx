import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Risk, Transaction } from '../../types/domain'
import { Button, EmptyState, RiskBadge, Table, TBody, Td, Th, THead, Tr, cn, focusRing } from '../../ui'
import { formatAmount, riskLevels, timeOf } from '../dashboard/metrics'

import { downloadCsv } from './csv'

type Sort = 'newest' | 'amount' | 'score'
const PAGE_SIZE = 25

/**
 * Searchable, filterable, sortable, paged transaction table.
 * `fixedRisk` limits the levels offered (e.g. alerts = High + Critical).
 */
export function TransactionList({
  transactions,
  onSelect,
  levels = riskLevels,
  exportName = 'nioryx-transactions.csv',
  caption,
}: {
  transactions: Transaction[]
  onSelect: (t: Transaction) => void
  levels?: Risk[]
  exportName?: string
  caption: string
}) {
  const [query, setQuery] = useState('')
  const [risk, setRisk] = useState<Risk | 'All'>('All')
  const [sort, setSort] = useState<Sort>('newest')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const rows = transactions.filter((t) => {
      if (!levels.includes(t.risk)) return false
      if (risk !== 'All' && t.risk !== risk) return false
      const text = `${t.id} ${t.merchant} ${t.account ?? ''} ${t.location} ${t.category}`.toLowerCase()
      return terms.every((w) => text.includes(w))
    })
    return [...rows].sort((a, b) =>
      sort === 'amount' ? b.amount - a.amount : sort === 'score' ? b.score - a.score : (timeOf(b) || 0) - (timeOf(a) || 0)
    )
  }, [transactions, levels, risk, query, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: 0 }
    for (const t of transactions) {
      if (!levels.includes(t.risk)) continue
      c.All++
      c[t.risk] = (c[t.risk] ?? 0) + 1
    }
    return c
  }, [transactions, levels])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search transactions</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(0)
            }}
            placeholder="Search ID, account, counterparty, location…"
            className="h-10 w-full rounded-md border border-line-strong bg-surface-2 pr-3 pl-9 font-sans text-base text-fg outline-none placeholder:text-fg-3 focus:border-signal focus:shadow-glow-signal"
          />
        </label>

        <div role="group" aria-label="Filter by risk" className="flex flex-wrap rounded-md border border-line bg-surface-1 p-1">
          {(['All', ...levels] as const).map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={risk === level}
              onClick={() => {
                setRisk(level)
                setPage(0)
              }}
              className={cn(
                'h-8 cursor-pointer rounded-sm border-0 px-3 text-sm',
                risk === level ? 'bg-surface-3 text-fg' : 'bg-transparent text-fg-3 hover:text-fg-2',
                focusRing
              )}
            >
              {level} <span className="font-mono text-xs text-fg-3">{counts[level] ?? 0}</span>
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-fg-3">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="h-10 rounded-md border border-line-strong bg-surface-2 px-2 font-sans text-sm text-fg"
          >
            <option value="newest">Newest</option>
            <option value="amount">Largest amount</option>
            <option value="score">Highest score</option>
          </select>
        </label>

        <Button size="sm" onClick={() => downloadCsv(filtered, exportName)} disabled={!filtered.length} icon={<Download size={14} aria-hidden="true" />}>
          Export CSV
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No matching transactions" description="Try a different search or risk filter." />
      ) : (
        <>
          <Table caption={caption}>
            <THead>
              <tr>
                <Th>ID</Th>
                <Th>Counterparty</Th>
                <Th className="max-lg:hidden">Account</Th>
                <Th className="max-md:hidden">Type / location</Th>
                <Th className="text-right">Amount</Th>
                <Th>Risk</Th>
                <Th className="max-sm:hidden">Time</Th>
              </tr>
            </THead>
            <TBody>
              {visible.map((t) => (
                <Tr key={t.id}>
                  <Td>
                    <button type="button" onClick={() => onSelect(t)} className={cn('cursor-pointer rounded-sm border-0 bg-transparent p-0 font-mono text-sm text-signal hover:underline', focusRing)}>
                      {t.id}
                    </button>
                  </Td>
                  <Td className="max-w-52 truncate text-fg">{t.merchant}</Td>
                  <Td className="max-w-40 truncate font-mono text-xs max-lg:hidden">{t.account ?? '—'}</Td>
                  <Td className="max-w-40 truncate max-md:hidden">{t.category === t.location ? t.location : `${t.category} · ${t.location}`}</Td>
                  <Td numeric>{formatAmount(t.amount, t.currency)}</Td>
                  <Td><RiskBadge level={t.risk} /></Td>
                  <Td className="font-mono text-xs whitespace-nowrap max-sm:hidden">{t.time}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>

          <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm text-fg-3">
            <span>
              {current * PAGE_SIZE + 1}–{current * PAGE_SIZE + visible.length} of {filtered.length.toLocaleString('en-IN')}
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={current === 0} onClick={() => setPage(current - 1)} icon={<ChevronLeft size={14} aria-hidden="true" />}>
                Previous
              </Button>
              <span className="font-mono text-xs">{current + 1} / {pages}</span>
              <Button size="sm" variant="ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                Next <ChevronRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  )
}
