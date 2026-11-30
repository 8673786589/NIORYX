import { AnimatePresence, motion } from 'framer-motion'
import {
  LockKeyhole
} from 'lucide-react'
import { NMark } from '../components/brand/NMark'
import { navItems } from './navItems'

/* ---------------- MAIN APPLICATION ---------------- */

/* ---------------- SIDEBAR ---------------- */

export function Sidebar({
  active,
  onNavigate,
  open,
  onClose,
}: {
  active: string
  onNavigate: (page: string) => void
  open: boolean
  onClose: () => void
}) {
  const groups = ['WORKSPACE', 'INTELLIGENCE', 'OPERATIONS']

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={`sidebar ${open ? 'sidebar-open' : ''}`}
        initial={{ x: -30, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="sidebar-brand">
          <NMark size={43} />
          <div>
            <strong>NIORYX.</strong>
            <span>BY AVYRNEX LABS</span>
            <small className="sidebar-brand-creator">
              CREATED BY VINAY KONDA REDDY
            </small>
          </div>
        </div>

        <div className="sidebar-scroll">
          {groups.map(group => (
            <div className="nav-group" key={group}>
              <span className="nav-group-label">{group}</span>

              {navItems
                .filter(item => item.group === group)
                .map(item => {
                  const Icon = item.icon
                  const selected = active === item.name

                  return (
                    <motion.button
                      key={item.name}
                      className={`nav-item ${selected ? 'active' : ''}`}
                      onClick={() => {
                        onNavigate(item.name)
                        onClose()
                      }}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Icon size={17} strokeWidth={1.7} />
                      <span>{item.name}</span>
                      {item.count && (
                        <small className="nav-count">{item.count}</small>
                      )}
                      {selected && <i className="nav-active-indicator" />}
                    </motion.button>
                  )
                })}
            </div>
          ))}
        </div>

        <div className="sidebar-security">
          <div className="security-icon">
            <LockKeyhole size={17} />
          </div>
          <div>
            <strong>Secure workspace</strong>
            <span>Local preview session</span>
          </div>
          <span className="security-status" />
        </div>

        <div className="sidebar-footer">
          <span>NIORYX PLATFORM</span>
          <span>BUILD 001.0.0</span>
        </div>
      </motion.aside>
    </>
  )
}
