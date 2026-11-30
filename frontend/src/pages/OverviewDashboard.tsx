import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  RefreshCw,
  ShieldAlert,
  Zap
} from 'lucide-react'
import { useState } from 'react'
import { GlobalActivityPanel } from '../components/GlobalActivityPanel'
import { MetricCard } from '../components/MetricCard'
import { SignalList } from '../components/SignalList'
import { TransactionTable } from '../components/TransactionTable'
import { ActivityChart } from '../components/charts/ActivityChart'
import { RiskRing } from '../components/charts/RiskRing'
import { stagger } from '../lib/motion'
import type { Transaction } from '../types/domain'

/* ---------------- OVERVIEW DASHBOARD ---------------- */

export function OverviewDashboard({
  onSelectTransaction,
  onNavigate,
  onRefresh,
  refreshing,
  transactions,
}: {
  onSelectTransaction: (transaction: Transaction) => void
  onNavigate: (page: string) => void
  onRefresh: () => void
  refreshing: boolean
  transactions: Transaction[]
}) {
  const [period, setPeriod] = useState('Last 24 hours')

  const flaggedTransactions = transactions.filter(
    transaction => transaction.risk !== 'Low'
  )

  const highRiskTransactions = transactions.filter(
    transaction =>
      transaction.risk === 'High' || transaction.risk === 'Critical'
  )

  const flaggedValue = flaggedTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  )

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount)

  return (
    <motion.div
      className="dashboard-page"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <div className="dashboard-topline">
        <span className="eyebrow"><i /> SYSTEM OVERVIEW / ACCOUNT DATA</span>

        <motion.button
          className="outline-button"
          onClick={onRefresh}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
        >
          <RefreshCw size={14} className={refreshing ? 'refresh-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh view'}
        </motion.button>
      </div>

      <div className="dashboard-title-row">
        <div>
          <h1>Intelligence, <span>in focus.</span></h1>
          <p>A clearer view of financial activity, emerging risk and signals that matter.</p>
        </div>

        <label className="period-select-wrap">
          <Clock3 size={14} />
          <select value={period} onChange={e => setPeriod(e.target.value)}>
            <option>Last 24 hours</option>
            <option>Last 7 days</option>
            <option>Last 30 days</option>
          </select>
          <ChevronDown size={13} />
        </label>
      </div>

      <div className="demo-banner">
        <AlertTriangle size={16} />
        <strong>DEMONSTRATION DATA</strong>
        <span>
          All figures and risk classifications are illustrative and are not connected to live financial systems.
        </span>
      </div>

      <motion.div className="metrics-grid" variants={stagger}>
        <MetricCard
          label="Transactions loaded"
          value={transactions.length.toLocaleString('en-IN')}
          change="API records"
          icon={Activity}
          accent="lime"
          index={0}
        />

        <MetricCard
          label="Flagged transactions"
          value={flaggedTransactions.length.toLocaleString('en-IN')}
          change="Non-low risk"
          icon={ShieldAlert}
          accent="gold"
          index={1}
        />

        <MetricCard
          label="Flagged transaction value"
          value={formatINR(flaggedValue)}
          change="Combined amount"
          icon={CircleDollarSign}
          accent="white"
          index={2}
        />

        <MetricCard
          label="High-risk transactions"
          value={highRiskTransactions.length.toLocaleString('en-IN')}
          change="High / critical"
          icon={Zap}
          accent="red"
          index={3}
        />
      </motion.div>

      <div className="dashboard-primary-grid">
        <GlobalActivityPanel />

        <SignalList
          onSelect={() => onNavigate('Fraud intelligence')}
        />
      </div>

      <div className="dashboard-secondary-grid">
        <ActivityChart />
        <RiskRing transactions={transactions} />
      </div>

      <TransactionTable
        onSelect={onSelectTransaction}
        transactions={transactions}
      />

      <motion.div
        className="dashboard-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <span>NIORYX INTELLIGENCE PLATFORM</span>
        <span>INSPIRED BY TIMELESS VALUES. ENGINEERED FOR THE FUTURE.</span>
        <span>CREATED BY VINAY KONDA REDDY · AVYRNEX LABS</span>
      </motion.div>
    </motion.div>
  )
}
