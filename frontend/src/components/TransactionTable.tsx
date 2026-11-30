import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Download,
  Eye,
  MapPin,
  Search,
  X
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { pageVariants } from '../lib/motion'
import type { Transaction } from '../types/domain'
import { money } from '../utils/money'

/* ---------------- TRANSACTION TABLE ---------------- */

export function TransactionTable({
  onSelect,
  transactions,
}: {
  onSelect: (transaction: Transaction) => void
  transactions: Transaction[]
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [exportMessage, setExportMessage] = useState('')

  const filtered = useMemo(() => {
    return transactions.filter(transaction => {
      const matchesQuery = [
        transaction.id,
        transaction.merchant,
        transaction.location,
        transaction.category,
      ].join(' ').toLowerCase().includes(query.toLowerCase())

      const matchesFilter =
        filter === 'All' || transaction.risk === filter

      return matchesQuery && matchesFilter
    })
  }, [transactions, query, filter])

  const exportCSV = () => {
    const header = [
      'Reference',
      'Merchant',
      'Category',
      'Amount',
      'Location',
      'Time',
      'Risk',
      'Score',
    ]

    const rows = filtered.map(item => [
      item.id,
      item.merchant,
      item.category,
      item.amount,
      item.location,
      item.time,
      item.risk,
      item.score,
    ])

    const csv = [header, ...rows]
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'nioryx-transactions.csv'
    link.click()

    URL.revokeObjectURL(url)
    setExportMessage('CSV exported')
    window.setTimeout(() => setExportMessage(''), 2500)
  }

  return (
    <motion.section
      className="panel transaction-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header transaction-heading">
        <div>
          <span className="panel-eyebrow">TRANSACTION INTELLIGENCE</span>
          <h3>Priority transaction feed</h3>
          <p>Review and investigate illustrative transaction events</p>
        </div>

        <motion.button
          className="outline-button export-button"
          onClick={exportCSV}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
        >
          <Download size={15} />
          Export CSV
        </motion.button>
      </div>

      <div className="transaction-controls">
        <div className="transaction-search">
          <Search size={16} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search reference, merchant, region..."
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>

        <select
          className="table-filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          aria-label="Filter by risk"
        >
          <option>All</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>

        <span className="record-count">{filtered.length} RECORDS</span>
      </div>

      {exportMessage && (
        <motion.div
          className="export-feedback"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <CheckCircle2 size={14} />
          {exportMessage}
        </motion.div>
      )}

      <div className="table-scroll">
        <table className="transaction-table">
          <thead>
            <tr>
              <th>REFERENCE</th>
              <th>MERCHANT / ENTITY</th>
              <th>LOCATION</th>
              <th>AMOUNT</th>
              <th>RISK</th>
              <th>SCORE</th>
              <th>TIME</th>
              <th />
            </tr>
          </thead>

          <tbody>
            <AnimatePresence mode="popLayout">
              {filtered.map((item, index) => (
                <motion.tr
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ delay: index * 0.035 }}
                  onClick={() => onSelect(item)}
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter') onSelect(item)
                  }}
                >
                  <td className="reference-cell">{item.id}</td>

                  <td>
                    <strong>{item.merchant}</strong>
                    <span className="table-subtext">{item.category}</span>
                  </td>

                  <td className="location-cell">
                    <MapPin size={12} />
                    {item.location}
                  </td>

                  <td className="amount-cell">{money(item.amount)}</td>

                  <td>
                    <span className={`risk-badge risk-${item.risk.toLowerCase()}`}>
                      {item.risk}
                    </span>
                  </td>

                  <td>
                    <div className="score-cell">
                      <strong>{item.score}</strong>
                      <div className="score-track">
                        <i
                          style={{
                            width: `${item.score}%`,
                            background: item.score >= 85
                              ? '#ff6868'
                              : item.score >= 55
                                ? '#d6b36a'
                                : '#b7f34a',
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="time-cell">{item.time}</td>

                  <td>
                    <button
                      className="row-view-button"
                      aria-label={`View ${item.id}`}
                      onClick={e => {
                        e.stopPropagation()
                        onSelect(item)
                      }}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="table-empty">
            <Search size={22} />
            <strong>No matching transactions</strong>
            <span>Try a different search or risk filter.</span>
          </div>
        )}
      </div>

      <div className="table-footer">
        <span>DEMONSTRATION DATA · NOT CONNECTED TO LIVE FINANCIAL SYSTEMS</span>
        <span>Showing {filtered.length} of {transactions.length}</span>
      </div>
    </motion.section>
  )
}
