import { useState, type ReactNode } from 'react'
import type { DataSourceKey } from '../features/data/dataSources'
import { Drawer } from '../ui'
import { MobileNav } from './MobileNav'
import { NavList, Sidebar, type NavCounts } from './Sidebar'
import { Topbar, type LiveStatus } from './Topbar'

/**
 * The frame around every page.
 *
 *   phone  (< 768px):  top bar + content + bottom bar (+ "More" drawer)
 *   tablet (768px+):   icon rail + top bar + content
 *   desktop (1024px+): full sidebar + top bar + content
 */
export function AppShell({
  activePage,
  onNavigate,
  counts,
  accessToken,
  onSignIn,
  onSignOut,
  onSearch,
  liveStatus,
  onSourceChange,
  onHelp,
  children,
}: {
  onSourceChange: (key: DataSourceKey) => void
  onHelp: () => void
  activePage: string
  onNavigate: (page: string) => void
  counts: NavCounts
  accessToken: string | null
  onSignIn: () => void
  onSignOut: () => void
  onSearch: () => void
  liveStatus: LiveStatus
  children: ReactNode
}) {
  const [moreOpen, setMoreOpen] = useState(false)

  const go = (page: string) => {
    onNavigate(page)
    setMoreOpen(false)
  }

  return (
    <div className="nx-ds flex min-h-dvh bg-ink font-sans text-fg">
      {/* Keyboard users can jump past the navigation. */}
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-gold px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <Sidebar active={activePage} onNavigate={go} counts={counts} signedIn={Boolean(accessToken)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          page={activePage}
          onSearch={onSearch}
          accessToken={accessToken}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          liveStatus={liveStatus}
          onSourceChange={onSourceChange}
          onHelp={onHelp}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="relative flex-1 bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgb(94_230_216/0.05),transparent)] pb-20 outline-none md:pb-0"
        >
          {children}
        </main>
      </div>

      <MobileNav active={activePage} onNavigate={go} onMore={() => setMoreOpen(true)} counts={counts} />

      <Drawer open={moreOpen} onClose={() => setMoreOpen(false)} title="All pages">
        <NavList active={activePage} onNavigate={go} counts={counts} />
      </Drawer>
    </div>
  )
}
