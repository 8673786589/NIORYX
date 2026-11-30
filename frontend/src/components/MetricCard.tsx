import { motion } from 'framer-motion'
import {
  ArrowUpRight
} from 'lucide-react'
import { pageVariants } from '../lib/motion'

/* ---------------- METRIC CARD ---------------- */

export function MetricCard({
  label,
  value,
  change,
  icon: Icon,
  accent = 'lime',
  index = 0,
}: {
  label: string
  value: string
  change: string
  icon: React.ElementType
  accent?: string
  index?: number
}) {
  return (
    <motion.div
      className={`metric-card metric-${accent}`}
      variants={pageVariants}
      whileHover={{ y: -5, borderColor: 'rgba(183,243,74,.32)' }}
      transition={{ duration: 0.25 }}
    >
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">
          <Icon size={19} strokeWidth={1.6} />
        </div>
      </div>

      <motion.strong
        className="metric-value"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 + index * 0.08, duration: 0.5 }}
      >
        {value}
      </motion.strong>

      <div className="metric-bottom">
        <span className="metric-change">
          <ArrowUpRight size={13} />
          {change}
        </span>
        <span>current account snapshot</span>
      </div>
      <div className="metric-decoration" />
    </motion.div>
  )
}
