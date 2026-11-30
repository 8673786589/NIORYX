import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  Search
} from 'lucide-react'
import { useState } from 'react'
import { navItems } from '../layout/navItems'

/* ---------------- SEARCH OVERLAY ---------------- */

export function SearchOverlay({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean
  onClose: () => void
  onNavigate: (page: string) => void
}) {
  const [query, setQuery] = useState('')

  const closeSearch = () => {
    setQuery('')
    onClose()
  }

  const results = navItems.filter(item =>
    item.name.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeSearch}
        >
          <motion.div
            className="search-dialog"
            initial={{ opacity: 0, y: -20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={event => event.stopPropagation()}
          >
            <div className="search-dialog-input">
              <Search size={20} />
              <input
                autoFocus
                placeholder="Search NIORYX workspace..."
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              <button onClick={closeSearch}>ESC</button>
            </div>

            <div className="search-results">
              <span className="panel-eyebrow">WORKSPACE NAVIGATION</span>

              {results.map(item => {
                const Icon = item.icon

                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      onNavigate(item.name)
                      closeSearch()
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.name}</span>
                    <ArrowUpRight size={14} />
                  </button>
                )
              })}

              {results.length === 0 && (
                <p className="search-no-results">
                  No matching workspace sections.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
