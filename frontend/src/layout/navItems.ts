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
  Wallet
} from 'lucide-react'

export const navItems = [
  { name: 'Overview', icon: LayoutDashboard, group: 'WORKSPACE' },
  { name: 'Transactions', icon: Wallet, group: 'WORKSPACE', count: '12' },
  { name: 'Fraud intelligence', icon: Fingerprint, group: 'WORKSPACE' },
  { name: 'Risk monitoring', icon: ShieldAlert, group: 'WORKSPACE', count: '17' },
  { name: 'Global activity', icon: Globe2, group: 'INTELLIGENCE' },
  { name: 'Entity network', icon: Network, group: 'INTELLIGENCE' },
  { name: 'AI intelligence', icon: BrainCircuit, group: 'INTELLIGENCE' },
  { name: 'Dataset Intelligence', icon: Database, group: 'INTELLIGENCE' },
  { name: 'Investigations', icon: FileSearch, group: 'OPERATIONS', count: '4' },
  { name: 'Evidence centre', icon: Database, group: 'OPERATIONS' },
  { name: 'Reports', icon: FileText, group: 'OPERATIONS' },
]
