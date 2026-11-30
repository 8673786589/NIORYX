import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronDown,
  Clock3,
  Menu,
  Search,
  ShieldCheck
} from 'lucide-react'
import { useEffect, useState } from 'react'

/* ---------------- TOP BAR ---------------- */

export function Topbar({
  onMenu,
  onSearch,
  onLogout,
  signedIn,
  onSignIn,
}: {
  onMenu: () => void
  onSearch: () => void
  onLogout: () => void
  signedIn: boolean
  onSignIn: () => void
}) {
  const [time, setTime] = useState(new Date())
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-button mobile-menu" onClick={onMenu}>
          <Menu size={19} />
        </button>
        <span className="topbar-breadcrumb">NIORYX</span>
        <span className="breadcrumb-separator">/</span>
        <span className="topbar-current">INTELLIGENCE WORKSPACE</span>
      </div>

      <div className="topbar-right">
        <div className="environment-status">
          <i />
          <span>DEMO ENVIRONMENT</span>
        </div>

        <div className="topbar-clock">
          <Clock3 size={14} />
          <span>{time.toLocaleTimeString('en-GB')}</span>
        </div>

        <button
          className="icon-button"
          aria-label="Search"
          onClick={onSearch}
        >
          <Search size={17} />
        </button>

        <div className="topbar-popover-wrap">
          <button
            className="icon-button notification-button"
            aria-label="Notifications"
            onClick={() => {
              setNotificationsOpen(!notificationsOpen)
              setProfileOpen(false)
            }}
          >
            <Bell size={17} />
            <i />
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                className="topbar-popover"
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <div className="popover-heading">
                  <strong>Notifications</strong>
                  <span>03</span>
                </div>

                <div className="notification-item">
                  <AlertTriangle size={16} />
                  <div>
                    <strong>Critical signal detected</strong>
                    <span>Illustrative transaction alert</span>
                  </div>
                </div>

                <div className="notification-item">
                  <ShieldCheck size={16} />
                  <div>
                    <strong>System integrity</strong>
                    <span>Local preview environment active</span>
                  </div>
                </div>

                <div className="notification-item">
                  <Activity size={16} />
                  <div>
                    <strong>Intelligence update</strong>
                    <span>Demonstration data refreshed</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!signedIn ? (
          <button className="outline-button" onClick={onSignIn}>
            Sign in
          </button>
        ) : (
          <button className="outline-button" onClick={onLogout}>
            Sign out
          </button>
        )}

        {signedIn && (
        <div className="topbar-popover-wrap">
          <button
            className="profile-button"
            onClick={() => {
              setProfileOpen(!profileOpen)
              setNotificationsOpen(false)
            }}
          >
            VK
            <ChevronDown size={12} />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                className="topbar-popover profile-popover"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <strong>Authenticated workspace</strong>
                <span>NIORYX secure session</span>
                <button
                  onClick={() => {
                    setProfileOpen(false)
                    onLogout()
                  }}
                >
                  Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}
      </div>
    </header>
  )
}
