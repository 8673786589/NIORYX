import { motion } from 'framer-motion'
import {
  AlertTriangle
} from 'lucide-react'
import { SectionHeading } from '../components/SectionHeading'
import { TransactionTable } from '../components/TransactionTable'
import { pageVariants } from '../lib/motion'
import type { Transaction } from '../types/domain'

/* ---------------- TRANSACTION PAGE ---------------- */

export function TransactionsPage({
  onSelectTransaction,
  transactions,
}: {
  onSelectTransaction: (transaction: Transaction) => void
  transactions: Transaction[]
}) {
  const flaggedCount = transactions.filter(
    transaction => transaction.risk !== 'Low'
  ).length

  const highRiskCount = transactions.filter(
    transaction =>
      transaction.risk === 'High' || transaction.risk === 'Critical'
  ).length

  return (
    <motion.div
      className="workspace-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <SectionHeading
        eyebrow="TRANSACTION INTELLIGENCE"
        title={<>Every movement. <span>Every signal.</span></>}
        description="Examine authenticated account transactions, risk classifications and transaction pathways."
      />

      <div className="workspace-stat-grid">
        <div className="workspace-stat">
          <span>Transactions loaded</span>
          <strong>{transactions.length.toLocaleString('en-IN')}</strong>
        </div>

        <div className="workspace-stat">
          <span>Flagged transactions</span>
          <strong>{flaggedCount.toLocaleString('en-IN')}</strong>
        </div>

        <div className="workspace-stat">
          <span>High / critical records</span>
          <strong>{highRiskCount.toLocaleString('en-IN')}</strong>
        </div>
      </div>

      <TransactionTable
        onSelect={onSelectTransaction}
        transactions={transactions}
      />

      <div className="workspace-disclaimer">
        <AlertTriangle size={14} />
        Demonstration records only. No live payment network is connected.
      </div>
    </motion.div>
  )
}
