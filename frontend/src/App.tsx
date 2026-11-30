import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { SearchOverlay } from './components/SearchOverlay'
import { TransactionDrawer } from './components/TransactionDrawer'
import { GoldenCursor } from './components/brand/GoldenCursor'
import { Intro } from './features/intro/Intro'
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts'
import { useLiveTransactions } from './hooks/useLiveTransactions'
import { AppShell } from './layout/AppShell'
import { pageTransition } from './lib/motion'
import DatasetIntelligence from './pages/DatasetIntelligence'
import { IntelligenceWorkspace } from './pages/IntelligenceWorkspace'
import { OverviewDashboard } from './pages/OverviewDashboard'
import { SignIn } from './pages/SignInPage'
import { TransactionsPage } from './pages/TransactionsPage'
import type { FraudScreenResult, Transaction } from './types/domain'
import { Skeleton } from './ui'

// Heavy page (graph library): downloaded only when it is opened.
const NetworkPage = lazy(() => import('./pages/NetworkPage'))

export default function App() {
  const [, setLastFraudScreenResult] =
    useState<FraudScreenResult | null>(null)
  const [showIntro, setShowIntro] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    sessionStorage.getItem('nioryx_access_token')
  )
  const [activePage, setActivePage] = useState('Overview')
  const [searchOpen, setSearchOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null)

  // Expired or revoked session: drop it; the feed then reloads publicly.
  const {
    transactions: liveTransactions,
    total: transactionTotal,
    loading: transactionRequestRunning,
    initialLoading: transactionLoading,
    error: transactionError,
    updatedAt: transactionsUpdatedAt,
    clearError: clearTransactionError,
    refresh: refreshTransactions,
    reload: reloadTransactions,
  } = useLiveTransactions(
    accessToken,
    () => {
      sessionStorage.removeItem('nioryx_access_token')
      setAccessToken(null)
    },
    { pollMs: 30_000 }
  )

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
  }

  useGlobalShortcuts({
    onToggleSearch: () => setSearchOpen(value => !value),
    onEscape: () => {
      setSearchOpen(false)
      setSelectedTransaction(null)
    },
  })

  // Menu counts come from the live feed only (no hard-coded numbers).
  const feedReady = liveTransactions.length > 0 || (!transactionLoading && !transactionError)
  const counts = feedReady
    ? {
        transactions: liveTransactions.length,
        alerts: liveTransactions.filter(
          t => t.risk === 'High' || t.risk === 'Critical'
        ).length,
      }
    : {}

  const page =
    activePage === 'Overview' ? (
      <OverviewDashboard
        transactions={liveTransactions}
        total={transactionTotal}
        loading={transactionLoading}
        refreshing={transactionRequestRunning}
        error={transactionError}
        updatedAt={transactionsUpdatedAt}
        onRefresh={refreshTransactions}
        onSelectTransaction={setSelectedTransaction}
        onNavigate={navigate}
      />
    ) : activePage === 'Transactions' ? (
      <TransactionsPage
        onSelectTransaction={setSelectedTransaction}
        transactions={liveTransactions}
      />
    ) : activePage === 'Dataset Intelligence' ? (
      <DatasetIntelligence />
    ) : activePage === 'Entity network' ? (
      <Suspense
        fallback={
          <div role="status">
            <span className="sr-only">Loading network page</span>
            <Skeleton height={560} />
          </div>
        }
      >
        <NetworkPage
          transactions={liveTransactions}
          onSelectTransaction={setSelectedTransaction}
        />
      </Suspense>
    ) : (
      <IntelligenceWorkspace page={activePage} />
    )

  return (
    // reducedMotion="user": every framer-motion animation follows the
    // OS "reduce motion" setting.
    <MotionConfig reducedMotion="user">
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.4 } }}
            >
              <AppShell
                activePage={activePage}
                onNavigate={navigate}
                counts={counts}
                signedIn={Boolean(accessToken)}
                onSignIn={() => setSignInOpen(true)}
                onSignOut={handleLogout}
                onSearch={() => setSearchOpen(true)}
                liveStatus={{
                  loading: transactionLoading,
                  error: Boolean(transactionError),
                  count: liveTransactions.length,
                }}
              >
                <div className="page-content">
                  {/* One calm transition per page change. */}
                  <AnimatePresence mode="wait">
                    <motion.div key={activePage} {...pageTransition}>
                      {page}
                    </motion.div>
                  </AnimatePresence>

                  {/* The Overview shows its own loading/error states. */}
                  {activePage !== 'Overview' && transactionLoading && (
                    <div role="status" className="workspace-disclaimer">
                      Loading live transaction records...
                    </div>
                  )}

                  {activePage !== 'Overview' && transactionError && (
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

                  {activePage !== 'Overview' &&
                    !transactionLoading &&
                    !transactionError &&
                    liveTransactions.length === 0 && (
                      <div className="workspace-disclaimer">
                        No transaction records have been returned by the API.
                      </div>
                    )}
                </div>
              </AppShell>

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
    </MotionConfig>
  )
}
