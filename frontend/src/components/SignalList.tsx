import { motion } from 'framer-motion'
import {
  ArrowRight
} from 'lucide-react'
import { signals } from '../data/demo'
import { pageVariants } from '../lib/motion'

export function SignalList({
  onSelect,
}: {
  onSelect: (signal: string) => void
}) {
  return (
    <motion.section
      className="panel signals-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">PRIORITY SIGNALS</span>
          <h3>Attention required</h3>
        </div>
        <span className="signal-count">03</span>
      </div>

      <div className="signal-list">
        {signals.map((signal, index) => {
          const Icon = signal.icon

          return (
            <motion.button
              className={`signal-row signal-${signal.risk}`}
              key={signal.title}
              onClick={() => onSelect(signal.title)}
              whileHover={{ x: 4, backgroundColor: 'rgba(255,255,255,.035)' }}
              whileTap={{ scale: 0.99 }}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="signal-icon">
                <Icon size={17} />
              </div>

              <div className="signal-copy">
                <strong>{signal.title}</strong>
                <span>{signal.description}</span>
              </div>

              <ArrowRight size={15} className="signal-arrow" />
            </motion.button>
          )
        })}
      </div>

      <div className="signal-footer">
        <span>Illustrative intelligence feed</span>
        <span><i /> SIMULATED</span>
      </div>
    </motion.section>
  )
}
