import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AlertTriangle, Database, Film, HelpCircle, LogIn, LogOut, RefreshCw } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { TransactionDrawer } from './components/TransactionDrawer'
import { GoldenCursor } from './components/brand/GoldenCursor'
import { CommandPalette, type Command } from './features/command/CommandPalette'
import { ShortcutsDialog } from './features/command/ShortcutsDialog'
import { goShortcuts } from './features/command/shortcuts'
import { ActiveDataPanel } from './features/data/ActiveDataPanel'
import { dataSources, sourceInfo } from './features/data/dataSources'
import { Intro } from './features/intro/Intro'
import { useDataSource } from './hooks/useDataSource'
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts'
import { useLiveTransactions } from './hooks/useLiveTransactions'
import { AppShell } from './layout/AppShell'
import { navItems } from './layout/navItems'
import { pageTransition } from './lib/motion'
import { IntelligenceWorkspace } from './pages/IntelligenceWorkspace'
import { OverviewDashboard } from './pages/OverviewDashboard'
import { SignIn } from './pages/SignInPage'
import { TransactionsPage } from './pages/TransactionsPage'
import type { FraudScreenResult, Transaction } from './types/domain'
import { Skeleton } from './ui'

// Heavy pages (graph library / three.js): downloaded only when opened.
const NetworkPage = lazy(() => import('./pages/NetworkPage'))
const DatasetIntelligence = lazy(() => import('./pages/DatasetIntelligence'))

const EMPTY: Transaction[] = []
const INTRO_SEEN = 'nioryx_intro_seen'

function introSeen() {
  try {
    return sessionStorage.getItem(INTRO_SEEN) === '1'
  } catch {
    return false
  }
}

function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Skeleton height={560} />
    </div>
  )
}

export default function App() {
  const [, setLastFraudScreenResult] =
    useState<FraudScreenResult | null>(null)
  // The intro plays once per browser session (replay it from Ctrl+K).
  const [showIntro, setShowIntro] = useState(() => !introSeen())
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    sessionStorage.getItem('nioryx_access_token')
  )
  const [activePage, setActivePage] = useState('Overview')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null)

  // Expired or revoked session: drop it; the feed then reloads publicly.
  const live = useLiveTransactions(
    accessToken,
    () => {
      sessionStorage.removeItem('nioryx_access_token')
      setAccessToken(null)
    },
    { pollMs: 30_000 }
  )

  // Which data every module shows: live, or a research dataset.
  const data = useDataSource()
  const isLive = data.source === 'live'
  const active = isLive
    ? {
        transactions: live.transactions,
        total: live.total,
        loading: live.initialLoading,
        refreshing: live.loading,
        error: live.error,
        updatedAt: live.updatedAt,
        refresh: live.refresh,
      }
    : {
        transactions: data.dataset?.transactions ?? EMPTY,
        total: data.dataset?.total ?? 0,
        loading: data.datasetLoading,
        refreshing: data.datasetLoading,
        error: data.datasetError,
        updatedAt: data.dataset?.loadedAt ?? null,
        refresh: data.retryDataset,
      }

  // The dashboard is public. The sign-in screen opens only when asked for.
  const [signInOpen, setSignInOpen] = useState(false)

  const enterDashboard = () => {
    setShowIntro(false)
    try {
      sessionStorage.setItem(INTRO_SEEN, '1')
    } catch {
      // Storage blocked: the intro will simply play again next time.
    }
  }

  const handleLogout = () => {
    const token = accessToken
    sessionStorage.removeItem('nioryx_access_token')
    setAccessToken(null)
    setSelectedTransaction(null)
    live.clearError()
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

  const inWorkspace = !showIntro && !(signInOpen && !accessToken)

  useGlobalShortcuts({
    enabled: inWorkspace,
    onPalette: () => setPaletteOpen(value => !value),
    onHelp: () => setHelpOpen(true),
    onGo: navigate,
    onRefresh: active.refresh,
    onEscape: () => {
      setPaletteOpen(false)
      setSelectedTransaction(null)
    },
  })

  // Everything the command palette can do (besides searching data).
  const commands: Command[] = [
    ...navItems.map(item => {
      const Icon = item.icon
      const go = goShortcuts.find(s => s.page === item.name)
      return {
        id: `page-${item.name}`,
        group: 'Pages' as const,
        label: item.name,
        hint: item.group.toLowerCase(),
        icon: <Icon size={16} />,
        shortcut: go ? `G ${go.key.toUpperCase()}` : undefined,
        run: () => navigate(item.name),
      }
    }),
    ...dataSources
      .filter(s => s.key !== data.source)
      .map(s => ({
        id: `source-${s.key}`,
        group: 'Actions' as const,
        label: `Show ${s.label} data everywhere`,
        hint: s.description,
        keywords: 'data source dataset switch paysim banksim credit card live',
        icon: <Database size={16} />,
        run: () => data.setSource(s.key),
      })),
    { id: 'refresh', group: 'Actions', label: 'Refresh data', icon: <RefreshCw size={16} />, shortcut: 'Shift R', run: active.refresh },
    accessToken
      ? { id: 'signout', group: 'Actions', label: 'Sign out', keywords: 'logout log out', icon: <LogOut size={16} />, run: handleLogout }
      : { id: 'signin', group: 'Actions', label: 'Sign in', keywords: 'login log in account create', icon: <LogIn size={16} />, run: () => setSignInOpen(true) },
    { id: 'help', group: 'Actions', label: 'Show keyboard shortcuts', keywords: 'help keys', icon: <HelpCircle size={16} />, shortcut: '?', run: () => setHelpOpen(true) },
    { id: 'intro', group: 'Actions', label: 'Replay intro', keywords: 'animation welcome start', icon: <Film size={16} />, run: () => setShowIntro(true) },
  ]

  // Menu counts come from the active data only (no hard-coded numbers).
  const feedReady = active.transactions.length > 0 || (!active.loading && !active.error)
  const counts = feedReady
    ? {
        transactions: active.transactions.length,
        alerts: active.transactions.filter(
          t => t.risk === 'High' || t.risk === 'Critical'
        ).length,
      }
    : {}

  const page =
    activePage === 'Overview' ? (
      <OverviewDashboard
        source={data.source}
        transactions={active.transactions}
        total={active.total}
        loading={active.loading}
        refreshing={active.refreshing}
        error={active.error}
        updatedAt={active.updatedAt}
        onRefresh={active.refresh}
        onSelectTransaction={setSelectedTransaction}
        onNavigate={navigate}
      />
    ) : activePage === 'Transactions' ? (
      <TransactionsPage
        onSelectTransaction={setSelectedTransaction}
        transactions={active.transactions}
      />
    ) : activePage === 'Dataset Intelligence' ? (
      <Suspense fallback={<PageSkeleton label="Loading dataset intelligence" />}>
        <DatasetIntelligence />
      </Suspense>
    ) : activePage === 'Entity network' ? (
      <Suspense fallback={<PageSkeleton label="Loading network page" />}>
        <NetworkPage
          source={data.source}
          transactions={active.transactions}
          onSelectTransaction={setSelectedTransaction}
        />
      </Suspense>
    ) : (
      <>
        {/* Every other module shows the active data source too. */}
        {active.transactions.length > 0 && (
          <ActiveDataPanel
            source={data.source}
            transactions={active.transactions}
            total={active.total}
            module={activePage}
            onSelect={setSelectedTransaction}
            onNavigate={navigate}
          />
        )}
        <IntelligenceWorkspace page={activePage} />
      </>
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
              liveCount={live.updatedAt ? live.total : null}
            />
          ) : signInOpen && !accessToken ? (
            <SignIn
              key="nioryx-sign-in"
              onLogin={(token) => {
                sessionStorage.setItem('nioryx_access_token', token)
                setAccessToken(token)
                live.clearError()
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
                onSearch={() => setPaletteOpen(true)}
                onSourceChange={data.setSource}
                onHelp={() => setHelpOpen(true)}
                liveStatus={{
                  loading: active.loading,
                  error: Boolean(active.error),
                  count: active.transactions.length,
                  source: data.source,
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
                  {activePage !== 'Overview' && active.loading && (
                    <div role="status" className="workspace-disclaimer">
                      Loading {sourceInfo(data.source).name}…
                    </div>
                  )}

                  {activePage !== 'Overview' && active.error && (
                    <div role="alert" className="workspace-disclaimer">
                      <AlertTriangle size={14} />
                      {active.error}
                      <button
                        className="outline-button"
                        onClick={active.refresh}
                        disabled={active.refreshing}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {activePage !== 'Overview' &&
                    !active.loading &&
                    !active.error &&
                    active.transactions.length === 0 && (
                      <div className="workspace-disclaimer">
                        No transaction records have been returned for {sourceInfo(data.source).name}.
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
                  live.reload()
                }}
              />

              <CommandPalette
                open={paletteOpen}
                onClose={() => setPaletteOpen(false)}
                commands={commands}
                transactions={active.transactions}
                sourceLabel={sourceInfo(data.source).label}
                accessToken={accessToken}
                onOpenTransaction={setSelectedTransaction}
                onOpenCase={(c) => {
                  navigate('Investigations')
                  const tx = live.transactions.find(t => t.id === c.transaction_id)
                  if (tx) setSelectedTransaction(tx)
                }}
                onSignIn={() => setSignInOpen(true)}
              />

              <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
