import {
  BrainCircuit,
  Database,
  FileSearch,
  FileText,
  Fingerprint,
  Globe2,
  LayoutDashboard,
  Network,
  ShieldAlert,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

/** Live counts the shell can show next to a menu item (from real API data). */
export type NavCountKey = 'transactions' | 'alerts'

export type NavItem = {
  name: string
  icon: LucideIcon
  group: 'WORKSPACE' | 'INTELLIGENCE' | 'OPERATIONS'
  /** Short label for the phone bottom bar. */
  short?: string
  /** Shown in the phone bottom bar (max 4). */
  mobile?: boolean
  countKey?: NavCountKey
}

// Counts are no longer hard-coded: they come from live data, or are not shown.
export const navItems: NavItem[] = [
  { name: 'Overview', icon: LayoutDashboard, group: 'WORKSPACE', short: 'Overview', mobile: true },
  { name: 'Transactions', icon: Wallet, group: 'WORKSPACE', short: 'Transactions', mobile: true, countKey: 'transactions' },
  { name: 'Fraud intelligence', icon: Fingerprint, group: 'WORKSPACE' },
  { name: 'Risk monitoring', icon: ShieldAlert, group: 'WORKSPACE', short: 'Alerts', mobile: true, countKey: 'alerts' },
  { name: 'Global activity', icon: Globe2, group: 'INTELLIGENCE' },
  { name: 'Entity network', icon: Network, group: 'INTELLIGENCE', short: 'Network', mobile: true },
  { name: 'AI intelligence', icon: BrainCircuit, group: 'INTELLIGENCE' },
  { name: 'Dataset Intelligence', icon: Database, group: 'INTELLIGENCE' },
  { name: 'Investigations', icon: FileSearch, group: 'OPERATIONS' },
  { name: 'Evidence centre', icon: Database, group: 'OPERATIONS' },
  { name: 'Reports', icon: FileText, group: 'OPERATIONS' },
]

export const navGroups: NavItem['group'][] = ['WORKSPACE', 'INTELLIGENCE', 'OPERATIONS']
