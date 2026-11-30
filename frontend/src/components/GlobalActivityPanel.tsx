import { motion } from 'framer-motion'
import {
  MapPin,
  MoreHorizontal
} from 'lucide-react'
import { pageVariants } from '../lib/motion'
import { GlobeScene } from './three/GlobeScene'

/* ---------------- GLOBAL ACTIVITY PANEL ---------------- */

export function GlobalActivityPanel() {
  const regions = [
    { name: 'Asia Pacific', events: '42,891', width: '94%', level: 'ELEVATED' },
    { name: 'Europe', events: '38,214', width: '81%', level: 'HIGH' },
    { name: 'North America', events: '31,902', width: '67%', level: 'MODERATE' },
    { name: 'Middle East', events: '14,208', width: '42%', level: 'MODERATE' },
  ]

  return (
    <motion.section
      className="panel global-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">GLOBAL NETWORK / SIMULATED</span>
          <h3>Geospatial intelligence</h3>
          <p>Illustrative global transaction network</p>
        </div>
        <button className="icon-button">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="global-content">
        <div className="globe-container">
          <GlobeScene />
          <div className="globe-overlay-label">
            <span><i /> GLOBAL NETWORK / SIMULATED</span>
            <span><MapPin size={12} /> 17.3850° N · 78.4867° E</span>
          </div>
          <div className="globe-holo-card holo-card-a"><small>GLOBAL ROUTES</small><b>08,492</b><i>+12.8%</i></div>
          <div className="globe-holo-card holo-card-b"><small>NETWORK SIGNAL</small><b>ACTIVE</b><i>SIMULATED</i></div>
        </div>

        <div className="regional-activity">
          <span className="panel-eyebrow">REGIONAL ACTIVITY / 24H</span>

          {regions.map((region, i) => (
            <div className="region-row" key={region.name}>
              <div className="region-top">
                <strong>{region.name}</strong>
                <span>{region.events} events</span>
              </div>

              <div className="region-track">
                <motion.i
                  initial={{ width: 0 }}
                  animate={{ width: region.width }}
                  transition={{ duration: 1, delay: i * 0.12 }}
                />
              </div>

              <span className="region-level">{region.level}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
