import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle
} from 'lucide-react'
import { useState } from 'react'
import './App.css'
import { SearchOverlay } from './components/SearchOverlay'
import { TransactionDrawer } from './components/TransactionDrawer'
import { GoldenCursor } from './components/brand/GoldenCursor'
import { Intro } from './features/intro/Intro'
import { Sidebar } from './layout/Sidebar'
import { Topbar } from './layout/Topbar'
import DatasetIntelligence from './pages/DatasetIntelligence'
import { IntelligenceWorkspace } from './pages/IntelligenceWorkspace'
import { OverviewDashboard } from './pages/OverviewDashboard'
import { SignIn } from './pages/SignInPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts'
import { useLiveTransactions } from './hooks/useLiveTransactions'
import type { FraudScreenResult, Transaction } from './types/domain'

export default function App() {
  const [, setLastFraudScreenResult] =
    useState<FraudScreenResult | null>(null)
  const [showIntro, setShowIntro] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    sessionStorage.getItem('nioryx_access_token')
  )
  const [activePage, setActivePage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null)

  // Expired or revoked session: drop it; the feed then reloads publicly.
  const {
    transactions: liveTransactions,
    loading: transactionLoading,
    error: transactionError,
    clearError: clearTransactionError,
    refresh: refreshTransactions,
    reload: reloadTransactions,
  } = useLiveTransactions(accessToken, () => {
    sessionStorage.removeItem('nioryx_access_token')
    setAccessToken(null)
  })

  // The dashboard is public. The sign-in screen opens only when asked for.
  const [signInOpen, setSignInOpen] = useState(false)

  const enterDashboard = () => setShowIntro(false)
  const handleLogout = () => {
    const token = accessToken
    sessionStorage.removeItem('nioryx_access_token')
    setAccessToken(null)
    setSelectedTransaction(null)
    clearTransactionError()
    setActivePage('Overview')

    // Also end the session on the server (best effort).
    if (token) {
      void fetch('/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
  }

  const navigate = (page: string) => {
    setActivePage(page)
    setSidebarOpen(false)
  }

  useGlobalShortcuts({
    onToggleSearch: () => setSearchOpen(value => !value),
    onEscape: () => {
      setSearchOpen(false)
      setSidebarOpen(false)
      setSelectedTransaction(null)
    },
  })

  return (
    <div className="nioryx-app">
      <GoldenCursor />

      <AnimatePresence mode="wait">
        {showIntro ? (
          <Intro
            key="nioryx-intro"
            onEnter={enterDashboard}
          />
        ) : signInOpen && !accessToken ? (
          <SignIn
            key="nioryx-sign-in"
            onLogin={(token) => {
              sessionStorage.setItem('nioryx_access_token', token)
              setAccessToken(token)
              clearTransactionError()
              setSignInOpen(false)
            }}
            onClose={() => setSignInOpen(false)}
          />
        ) : (
          <motion.div
            key="nioryx-dashboard"
            className="app-shell"
            initial={{ opacity: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.7 }}
          >
            <div className="ambient-background">
              <i />
              <i />
              <i />
            </div>

            <Sidebar
              active={activePage}
              onNavigate={navigate}
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />

            <main className="main-content">
              <Topbar
                onMenu={() => setSidebarOpen(true)}
                onSearch={() => setSearchOpen(true)}
                onLogout={handleLogout}
                signedIn={Boolean(accessToken)}
                onSignIn={() => setSignInOpen(true)}
              />

              <div className="page-content">
                <AnimatePresence mode="wait">
                  {activePage === 'Overview' ? (
                    <OverviewDashboard
                      key="overview"
                      onSelectTransaction={setSelectedTransaction}
                      onNavigate={navigate}
                      onRefresh={refreshTransactions}
                      refreshing={transactionLoading}
                      transactions={liveTransactions}
                    />
                  ) : activePage === 'Transactions' ? (
                    <TransactionsPage
                      key="transactions"
                      onSelectTransaction={setSelectedTransaction}
                      transactions={liveTransactions}
                    />
                  ) : activePage === 'Dataset Intelligence' ? (
                    <DatasetIntelligence key="dataset-intelligence" />
                  ) : (
                    <IntelligenceWorkspace
                      key={activePage}
                      page={activePage}
                    />
                  )}
                </AnimatePresence>

                {transactionLoading && (
                  <div role="status" className="workspace-disclaimer">
                    Loading live transaction records...
                  </div>
                )}

                {transactionError && (
                  <div role="alert" className="workspace-disclaimer">
                    <AlertTriangle size={14} />
                    {transactionError}
                    <button
                      className="outline-button"
                      onClick={refreshTransactions}
                      disabled={transactionLoading}
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!transactionLoading &&
                  !transactionError &&
                  liveTransactions.length === 0 && (
                    <div className="workspace-disclaimer">
                      No transaction records have been returned by the API.
                    </div>
                  )}
              </div>
            </main>

            <TransactionDrawer
              transaction={selectedTransaction}
              onClose={() => setSelectedTransaction(null)}
              accessToken={accessToken}
              onScreenComplete={(result) => {
                setLastFraudScreenResult(result)
                reloadTransactions()
              }}
            />

            <SearchOverlay
              open={searchOpen}
              onClose={() => setSearchOpen(false)}
              onNavigate={navigate}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
