import {
  AlertTriangle,
  BrainCircuit,
  Database,
  FileSearch,
  FileText,
  Fingerprint,
  Globe2,
  MapPin,
  Network,
  ShieldAlert,
  Wallet
} from 'lucide-react'
import { WorkspaceVisualMarker } from '../pages/IntelligenceWorkspace'

/* ---------------- ACTIVITY CHART ---------------- */

export const activityData = [
  35, 48, 43, 61, 49, 68, 53, 46,
  72, 57, 83, 64, 74, 55, 88, 69,
  78, 61, 92, 73, 84, 67, 96, 76,
]

/* ---------------- PRIORITY SIGNALS ---------------- */

export const signals = [
  {
    title: 'Velocity spike detected',
    description: 'Singapore · 4 min ago',
    risk: 'critical',
    icon: AlertTriangle,
  },
  {
    title: 'Identity pattern mismatch',
    description: 'Frankfurt · 12 min ago',
    risk: 'high',
    icon: Fingerprint,
  },
  {
    title: 'Unusual geographic movement',
    description: 'Dubai · 21 min ago',
    risk: 'medium',
    icon: MapPin,
  },
]

export const workspaceDetails: Record<string, {
  eyebrow: string
  title: string
  description: string
  status: string
  icon: React.ElementType
  stats: { label: string; value: string }[]
  insights: { title: string; description: string; severity: string }[]
  component: React.ComponentType
}> = {
  'Transactions': {
    eyebrow: 'TRANSACTION INTELLIGENCE',
    title: 'The transaction engine.',
    description: 'Explore transaction pathways, connected events and illustrative financial activity.',
    status: 'NETWORK SIMULATION',
    icon: Wallet,
    stats: [
      { label: 'Sample transactions', value: '284,921' },
      { label: 'Flagged events', value: '1,284' },
      { label: 'Network nodes', value: '8,492' },
    ],
    insights: [
      { title: 'Transaction velocity anomaly', description: 'Illustrative signal · Singapore', severity: 'critical' },
      { title: 'Cross-border movement', description: 'Illustrative signal · Frankfurt', severity: 'high' },
      { title: 'Unusual payment sequence', description: 'Illustrative signal · Dubai', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Fraud intelligence': {
    eyebrow: 'FRAUD DETECTION INTELLIGENCE',
    title: 'Patterns beneath the surface.',
    description: 'A conceptual environment for examining anomalies, suspicious patterns and behavioural signals.',
    status: 'DETECTION SIMULATION',
    icon: Fingerprint,
    stats: [
      { label: 'Pattern clusters', value: '2,481' },
      { label: 'Anomaly signals', value: '384' },
      { label: 'Sample matches', value: '91.8%' },
    ],
    insights: [
      { title: 'Behavioural deviation', description: 'Illustrative model signal', severity: 'critical' },
      { title: 'Repeated identity pattern', description: 'Illustrative model signal', severity: 'high' },
      { title: 'Unusual account behaviour', description: 'Illustrative model signal', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Risk monitoring': {
    eyebrow: 'GLOBAL RISK MONITORING',
    title: 'See risk before it spreads.',
    description: 'Explore a conceptual threat radar and illustrative risk signals across the network.',
    status: 'RADAR SIMULATION',
    icon: ShieldAlert,
    stats: [
      { label: 'Critical signals', value: '17' },
      { label: 'High-risk events', value: '284' },
      { label: 'Regions monitored', value: '42' },
    ],
    insights: [
      { title: 'Critical exposure cluster', description: 'Illustrative regional signal', severity: 'critical' },
      { title: 'Elevated risk concentration', description: 'Illustrative regional signal', severity: 'high' },
      { title: 'Emerging risk movement', description: 'Illustrative regional signal', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Global activity': {
    eyebrow: 'GEOGRAPHIC INTELLIGENCE',
    title: 'Financial activity without borders.',
    description: 'Visualise illustrative cross-border activity and geographic transaction pathways.',
    status: 'GLOBAL SIMULATION',
    icon: Globe2,
    stats: [
      { label: 'Regions represented', value: '42' },
      { label: 'Illustrative routes', value: '1,842' },
      { label: 'Activity clusters', value: '86' },
    ],
    insights: [
      { title: 'Asia Pacific', description: 'Illustrative regional activity', severity: 'medium' },
      { title: 'European network', description: 'Illustrative regional activity', severity: 'high' },
      { title: 'Middle East corridor', description: 'Illustrative regional activity', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Entity network': {
    eyebrow: 'ENTITY RELATIONSHIP INTELLIGENCE',
    title: 'Discover the connections.',
    description: 'Explore conceptual relationships between accounts, identities, merchants and devices.',
    status: 'ENTITY GRAPH SIMULATION',
    icon: Network,
    stats: [
      { label: 'Entity nodes', value: '8,492' },
      { label: 'Relationships', value: '24,821' },
      { label: 'Connected clusters', value: '384' },
    ],
    insights: [
      { title: 'Shared device relationship', description: 'Illustrative entity connection', severity: 'critical' },
      { title: 'Account relationship cluster', description: 'Illustrative entity connection', severity: 'high' },
      { title: 'Merchant network connection', description: 'Illustrative entity connection', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'AI intelligence': {
    eyebrow: 'ARTIFICIAL INTELLIGENCE',
    title: 'Intelligence in motion.',
    description: 'A conceptual neural environment for model activity, explainability and anomaly analysis.',
    status: 'NEURAL SIMULATION',
    icon: BrainCircuit,
    stats: [
      { label: 'Model signals', value: '1,284' },
      { label: 'Sample confidence', value: '94.2%' },
      { label: 'Model versions', value: '08' },
    ],
    insights: [
      { title: 'Behavioural model activity', description: 'Illustrative model event', severity: 'medium' },
      { title: 'Anomaly classification', description: 'Illustrative model event', severity: 'high' },
      { title: 'Model evaluation', description: 'Illustrative model event', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Investigations': {
    eyebrow: 'INVESTIGATION STUDIO',
    title: 'Follow the evidence.',
    description: 'Explore connected case events, evidence relationships and investigation pathways.',
    status: 'CASE SIMULATION',
    icon: FileSearch,
    stats: [
      { label: 'Open sample cases', value: '04' },
      { label: 'Evidence items', value: '128' },
      { label: 'Connected entities', value: '384' },
    ],
    insights: [
      { title: 'Cross-border transaction case', description: 'Illustrative case record', severity: 'critical' },
      { title: 'Identity review case', description: 'Illustrative case record', severity: 'high' },
      { title: 'Merchant activity review', description: 'Illustrative case record', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Evidence centre': {
    eyebrow: 'DIGITAL EVIDENCE CENTRE',
    title: 'Preserve every detail.',
    description: 'Explore a conceptual evidence environment with integrity and verification indicators.',
    status: 'EVIDENCE SIMULATION',
    icon: Database,
    stats: [
      { label: 'Sample evidence items', value: '128' },
      { label: 'Integrity checks', value: '128' },
      { label: 'Evidence groups', value: '24' },
    ],
    insights: [
      { title: 'Evidence integrity check', description: 'Illustrative verification record', severity: 'medium' },
      { title: 'Transaction record attached', description: 'Illustrative evidence item', severity: 'high' },
      { title: 'Audit record available', description: 'Illustrative evidence item', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Reports': {
    eyebrow: 'INTELLIGENCE ANALYTICS',
    title: 'Turn signals into clarity.',
    description: 'Explore illustrative reporting, analytics and financial intelligence summaries.',
    status: 'ANALYTICS SIMULATION',
    icon: FileText,
    stats: [
      { label: 'Sample reports', value: '28' },
      { label: 'Data dimensions', value: '64' },
      { label: 'Reporting periods', value: '12' },
    ],
    insights: [
      { title: 'Risk exposure summary', description: 'Illustrative report', severity: 'high' },
      { title: 'Transaction activity report', description: 'Illustrative report', severity: 'medium' },
      { title: 'Investigation outcome report', description: 'Illustrative report', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
}
