import { motion } from 'framer-motion'
import { useState } from 'react'
import { activityData } from '../../data/demo'
import { pageVariants } from '../../lib/motion'

export function ActivityChart() {
  const [period, setPeriod] = useState('24H')
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <motion.section
      className="panel activity-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">NETWORK TELEMETRY</span>
          <h3>Transaction activity</h3>
          <p>Illustrative transaction volume</p>
        </div>

        <select
          className="panel-select"
          value={period}
          onChange={e => setPeriod(e.target.value)}
          aria-label="Activity time period"
        >
          <option value="24H">24H</option>
          <option value="7D">7D</option>
          <option value="30D">30D</option>
        </select>
      </div>

      <div className="activity-chart">
        <div className="chart-y-labels">
          <span>800</span>
          <span>600</span>
          <span>400</span>
          <span>200</span>
          <span>0</span>
        </div>

        <div className="chart-plot">
          <div className="chart-grid-lines">
            {[0, 1, 2, 3, 4].map(line => (
              <i key={line} />
            ))}
          </div>

          <div className="chart-bars">
            {activityData.map((value, index) => (
              <motion.div
                key={`${period}-${index}`}
                className={`chart-bar-wrap ${hovered === index ? 'bar-hovered' : ''}`}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
                initial={{ height: 0 }}
                animate={{ height: `${value}%` }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.018,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className={`chart-bar ${index % 5 === 3 ? 'bar-warning' : ''}`}>
                  {hovered === index && (
                    <span className="chart-tooltip">{value * 8} events</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-x-labels">
        <span>00:00</span>
        <span>04:00</span>
        <span>08:00</span>
        <span>12:00</span>
        <span>16:00</span>
        <span>20:00</span>
        <span>24:00</span>
      </div>

      <div className="chart-legend">
        <span><i className="legend-lime" />Transaction volume</span>
        <span><i className="legend-gold" />Flagged activity</span>
      </div>
    </motion.section>
  )
}
