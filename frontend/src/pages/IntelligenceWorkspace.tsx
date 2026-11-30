import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Eye,
  X
} from 'lucide-react'
import { useState } from 'react'
import { SectionHeading } from '../components/SectionHeading'
import { workspaceDetails } from '../data/demo'
import { pageVariants } from '../lib/motion'

/* ---------------- LIGHTWEIGHT WORKSPACE VISUALS ---------------- */
export function WorkspaceVisualMarker() { return null }

/* ---------------- INTELLIGENCE WORKSPACE ---------------- */

export function IntelligenceWorkspace({
  page,
}: {
  page: string
}) {
  const detail = workspaceDetails[page]
  const Icon = detail.icon

  const [selectedTab, setSelectedTab] = useState('Signals')
  const [sceneInfo, setSceneInfo] = useState(false)

  return (
    <motion.div
      className="workspace-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      key={page}
    >
      <div className="workspace-breadcrumb">
        <span>NIORYX</span>
        <span>/</span>
        <strong>{page.toUpperCase()}</strong>
      </div>

      <SectionHeading
        eyebrow={detail.eyebrow}
        title={detail.title}
        description={detail.description}
        action={
          <div className="workspace-status">
            <i />
            {detail.status}
          </div>
        }
      />

      <div className="workspace-stat-grid">
        {detail.stats.map((stat, i) => (
          <motion.div
            className="workspace-stat"
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </motion.div>
        ))}
      </div>

      <div className="intelligence-scene-grid">
        <section className="panel intelligence-scene-panel">
          <div className="panel-header">
            <div>
              <span className="panel-eyebrow">INTERACTIVE 3D ENVIRONMENT</span>
              <h3>{page} visualisation</h3>
              <p>Conceptual visual model · Demonstration only</p>
            </div>

            <button
              className="icon-button"
              onClick={() => setSceneInfo(!sceneInfo)}
              aria-label="Scene information"
            >
              <Eye size={17} />
            </button>
          </div>

          <div className={`intelligence-canvas intelligence-visual intelligence-visual-${page.toLowerCase().replaceAll(' ', '-')}`}>
            <div className="visual-hud-top">
              <span><i /> CONCEPTUAL SIGNAL MAP</span>
              <span>DEMONSTRATION DATA · NOT LIVE</span>
            </div>
            <div className="signal-orbit orbit-one" />
            <div className="signal-orbit orbit-two" />
            <div className="signal-core"><Icon size={27} /></div>
            <div className="signal-constellation">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} className={`signal-node node-${i + 1}`} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} className={`signal-link link-${i + 1}`} />
              ))}
            </div>
            <div className="visual-hud-bottom">
              <span>{detail.status}</span>
              <span>ILLUSTRATIVE MODEL</span>
            </div>

            <AnimatePresence>
              {sceneInfo && (
                <motion.div
                  className="scene-info-overlay"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                >
                  <button onClick={() => setSceneInfo(false)}>
                    <X size={14} />
                  </button>
                  <strong>{page} visual model</strong>
                  <p>
                    This is a conceptual 3D demonstration. Its objects and
                    movements are not connected to live transaction or
                    production intelligence data.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="scene-controls">
            <span><Icon size={14} /> {detail.status}</span>
            <span>Animated 2D intelligence visual · No 3D scene</span>
          </div>
        </section>

        <section className="panel workspace-insights-panel">
          <div className="panel-header">
            <div>
              <span className="panel-eyebrow">INTELLIGENCE FEED</span>
              <h3>Priority observations</h3>
              <p>Illustrative sample signals</p>
            </div>
            <span className="signal-count">{detail.insights.length.toString().padStart(2, '0')}</span>
          </div>

          <div className="workspace-insights">
            {detail.insights.map((insight, i) => (
              <motion.div
                key={insight.title}
                className="workspace-insight"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className={`insight-indicator insight-${insight.severity}`} />
                <div>
                  <strong>{insight.title}</strong>
                  <span>{insight.description}</span>
                </div>
                <ArrowUpRight size={15} />
              </motion.div>
            ))}
          </div>

          <div className="workspace-feed-footer">
            <span><i /> SIMULATED DATA FEED</span>
            <span>NOT LIVE</span>
          </div>
        </section>
      </div>

      <section className="panel intelligence-detail-panel">
        <div className="detail-tabs">
          {['Signals', 'Entities', 'Timeline'].map(tab => (
            <button
              key={tab}
              className={selectedTab === tab ? 'selected' : ''}
              onClick={() => setSelectedTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            className="detail-tab-content"
            key={selectedTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
          >
            {selectedTab === 'Signals' && (
              <>
                <div className="detail-row">
                  <span>Signal classification</span>
                  <strong>Illustrative anomaly indicators</strong>
                </div>
                <div className="detail-row">
                  <span>Assessment environment</span>
                  <strong>Local demonstration</strong>
                </div>
                <div className="detail-row">
                  <span>Operational status</span>
                  <strong>Conceptual visualisation</strong>
                </div>
              </>
            )}

            {selectedTab === 'Entities' && (
              <>
                <div className="detail-row">
                  <span>Entity relationship model</span>
                  <strong>Conceptual network</strong>
                </div>
                <div className="detail-row">
                  <span>Sample entities</span>
                  <strong>Accounts · Merchants · Devices</strong>
                </div>
                <div className="detail-row">
                  <span>Relationship data</span>
                  <strong>Illustrative only</strong>
                </div>
              </>
            )}

            {selectedTab === 'Timeline' && (
              <>
                <div className="detail-row">
                  <span>09:42:18</span>
                  <strong>Illustrative event received</strong>
                </div>
                <div className="detail-row">
                  <span>09:42:19</span>
                  <strong>Conceptual assessment stage</strong>
                </div>
                <div className="detail-row">
                  <span>09:42:20</span>
                  <strong>Sample signal recorded</strong>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      <div className="workspace-disclaimer">
        <AlertTriangle size={14} />
        Showing authenticated account records returned by the API.
        Risk classifications are generated by the current rule-based engine.
      </div>
    </motion.div>
  )
}
