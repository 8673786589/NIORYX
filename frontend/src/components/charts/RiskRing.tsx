import { motion } from 'framer-motion'
import {
  MoreHorizontal
} from 'lucide-react'
import { pageVariants } from '../../lib/motion'
import type { Transaction } from '../../types/domain'

/* ---------------- RISK DISTRIBUTION ---------------- */

export function RiskRing({ transactions }: { transactions: Transaction[] }) {
  const total = transactions.length

  const counts = {
    Critical: transactions.filter(t => t.risk === 'Critical').length,
    High: transactions.filter(t => t.risk === 'High').length,
    Medium: transactions.filter(t => t.risk === 'Medium').length,
    Low: transactions.filter(t => t.risk === 'Low').length,
  }

  const values = [
    { label: 'Critical', value: total ? (counts.Critical / total) * 100 : 0, color: '#ff6868' },
    { label: 'High', value: total ? (counts.High / total) * 100 : 0, color: '#d6b36a' },
    { label: 'Medium', value: total ? (counts.Medium / total) * 100 : 0, color: '#e9d77a' },
    { label: 'Low', value: total ? (counts.Low / total) * 100 : 0, color: '#b7f34a' },
  ]

  const radius = 48
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <motion.section
      className="panel risk-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">THREAT CLASSIFICATION</span>
          <h3>Risk distribution</h3>
          <p>Share of assessed account transactions</p>
        </div>
        <button className="icon-button small-icon-button">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="risk-content">
        <div className="risk-ring">
          <svg viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,.06)"
              strokeWidth="10"
            />

            {values.map((item, index) => {
              const dash = (item.value / 100) * circumference
              const currentOffset = offset
              offset += dash

              return (
                <motion.circle
                  key={item.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="10"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  strokeLinecap="butt"
                  transform="rotate(-90 60 60)"
                  initial={{ opacity: 0, strokeDasharray: `0 ${circumference}` }}
                  animate={{
                    opacity: 1,
                    strokeDasharray: `${dash} ${circumference - dash}`,
                  }}
                  transition={{ duration: 1.1, delay: index * 0.15 }}
                />
              )
            })}
          </svg>

          <div className="risk-ring-center">
            <strong>{total.toLocaleString('en-IN')}</strong>
            <span>TRANSACTIONS</span>
          </div>
        </div>

        <div className="risk-legend">
          {values.map(item => (
            <div className="risk-legend-row" key={item.label}>
              <span>
                <i style={{ background: item.color }} />
                {item.label}
              </span>
              <strong>{item.value.toFixed(1)}%</strong>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
