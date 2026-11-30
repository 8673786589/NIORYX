import { useState, type ReactNode } from 'react'
import { Download, RefreshCw, Search } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DemoDataBadge,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  RiskBadge,
  Skeleton,
  SkeletonText,
  Table,
  Tabs,
  TBody,
  Td,
  Th,
  THead,
  ToastProvider,
  Tr,
  useToast,
} from '../ui'
import type { Risk } from '../types/domain'

/*
 * /dev/ui: a living catalogue of the design system (development only).
 * Every value shown here is read from styles/tokens.css at runtime.
 */

const colorGroups: Array<{ title: string; tokens: string[] }> = [
  { title: 'Surfaces', tokens: ['ink', 'surface-1', 'surface-2', 'surface-3', 'line', 'line-strong'] },
  { title: 'Text', tokens: ['fg', 'fg-2', 'fg-3'] },
  { title: 'Accents', tokens: ['gold', 'gold-strong', 'signal', 'info', 'danger'] },
  { title: 'Risk', tokens: ['risk-low', 'risk-medium', 'risk-high', 'risk-critical'] },
]

const typeScale = ['4xl', '3xl', '2xl', 'xl', 'lg', 'md', 'base', 'sm', 'xs']

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

// WCAG contrast ratio between two #rrggbb colors.
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const m = hex.match(/^#([0-9a-f]{6})$/i)
    if (!m) return null
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(m[1].slice(i, i + 2), 16) / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const la = lum(a)
  const lb = lum(b)
  if (la === null || lb === null) return null
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="m-0 border-b border-line pb-2 font-display text-xl font-medium text-fg">{title}</h2>
      {children}
    </section>
  )
}

function Swatch({ token }: { token: string }) {
  const value = cssVar(`--color-${token}`)
  const ratio = contrast(value, cssVar('--color-ink'))
  return (
    <div className="flex flex-col gap-2">
      <div
        className="h-16 rounded-md border border-line-strong"
        style={{ background: `var(--color-${token})` }}
      />
      <div className="font-mono text-xs leading-5">
        <div className="text-fg">{token}</div>
        <div className="text-fg-3">{value}</div>
        {ratio !== null && (
          <div className={ratio >= 4.5 ? 'text-risk-low' : 'text-fg-3'}>
            {ratio.toFixed(1)}:1 on ink {ratio >= 4.5 ? '· AA text' : ''}
          </div>
        )}
      </div>
    </div>
  )
}

const sampleRows: Array<{ id: string; type: string; amount: string; risk: Risk }> = [
  { id: 'TX-0001', type: 'PAYMENT', amount: '9,839.64', risk: 'Low' },
  { id: 'TX-0002', type: 'TRANSFER', amount: '181.00', risk: 'Critical' },
  { id: 'TX-0003', type: 'CASH_OUT', amount: '229,133.94', risk: 'High' },
  { id: 'TX-0004', type: 'DEBIT', amount: '5,337.77', risk: 'Medium' },
]

function ToastDemo() {
  const toast = useToast()
  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => toast({ title: 'Filters applied', tone: 'info' })}>Info toast</Button>
      <Button onClick={() => toast({ title: 'Case saved', description: 'Investigation #42 updated.', tone: 'success' })}>
        Success toast
      </Button>
      <Button variant="danger" onClick={() => toast({ title: 'Screening failed', description: 'The API did not respond.', tone: 'danger' })}>
        Error toast
      </Button>
    </div>
  )
}

export default function DevUiPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedRow, setSelectedRow] = useState('TX-0002')

  return (
    <ToastProvider>
      <div className="nx-ds min-h-dvh bg-ink font-sans text-base text-fg">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:px-8">
          <header className="flex flex-col gap-2">
            <span className="font-mono text-xs tracking-widest text-fg-3 uppercase">NIORYX · /dev/ui</span>
            <h1 className="m-0 font-display text-3xl font-semibold">Design system</h1>
            <p className="m-0 max-w-2xl text-fg-2">
              Tokens live in <code className="font-mono text-signal">src/styles/tokens.css</code>; components in{' '}
              <code className="font-mono text-signal">src/ui/</code>. Available in development only.
            </p>
          </header>

          <Section title="Color">
            {colorGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-3">
                <h3 className="m-0 text-sm font-medium text-fg-3">{group.title}</h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                  {group.tokens.map((t) => (
                    <Swatch key={t} token={t} />
                  ))}
                </div>
              </div>
            ))}
          </Section>

          <Section title="Type scale">
            <div className="flex flex-col gap-3">
              {typeScale.map((size) => (
                <div key={size} className="flex items-baseline gap-4">
                  <span className="w-16 shrink-0 font-mono text-xs text-fg-3">{size}</span>
                  <span className="font-display text-fg" style={{ fontSize: `var(--text-${size})`, lineHeight: `var(--text-${size}--line-height)` }}>
                    Signal surfaces from noise
                  </span>
                </div>
              ))}
              <p className="m-0 font-mono text-base text-fg-2">Mono · 4,821,630.25 · TX-0002 · 0.13%</p>
            </div>
          </Section>

          <Section title="Radius, elevation and glow">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl'].map((r) => (
                <div key={r} className={`${r} flex h-20 items-end border border-line-strong bg-surface-2 p-3 font-mono text-xs text-fg-3`}>
                  {r}
                </div>
              ))}
              <div className="flex h-20 items-end rounded-lg bg-surface-1 p-3 font-mono text-xs text-fg-3 shadow-card">shadow-card</div>
              <div className="flex h-20 items-end rounded-lg bg-surface-1 p-3 font-mono text-xs text-fg-3 shadow-glow-signal">glow-signal</div>
              <div className="flex h-20 items-end rounded-lg bg-surface-1 p-3 font-mono text-xs text-fg-3 shadow-glow-gold">glow-gold</div>
              <div className="flex h-20 items-end rounded-lg bg-surface-1 p-3 font-mono text-xs text-fg-3 shadow-glow-critical">glow-critical</div>
            </div>
          </Section>

          <Section title="Button">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary</Button>
              <Button>Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button icon={<Download size={16} aria-hidden="true" />}>With icon</Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
              <Button size="sm" icon={<RefreshCw size={14} aria-hidden="true" />}>Small</Button>
            </div>
          </Section>

          <Section title="Badge">
            <div className="flex flex-wrap items-center gap-3">
              <RiskBadge level="Low" />
              <RiskBadge level="Medium" />
              <RiskBadge level="High" />
              <RiskBadge level="Critical" />
              <Badge>Neutral</Badge>
              <Badge tone="info">Info</Badge>
              <Badge tone="signal">Live</Badge>
              <Badge tone="gold">Brand</Badge>
              <DemoDataBadge />
            </div>
          </Section>

          <Section title="Card">
            <div className="grid gap-4 md:grid-cols-3">
              <Card title="Plain card" subtitle="Default surface">
                <p className="m-0 text-fg-2">Use for most content.</p>
              </Card>
              <Card title="Key metric" subtitle="glow=signal" glow="signal" actions={<Badge tone="signal">Live</Badge>}>
                <p className="m-0 font-mono text-3xl text-fg">4,821</p>
              </Card>
              <Card title="Glass card" subtitle="glass, use sparingly" glass>
                <p className="m-0 text-fg-2">Over busy backgrounds only.</p>
              </Card>
            </div>
          </Section>

          <Section title="Input">
            <div className="grid gap-4 md:grid-cols-3">
              <Input label="Search transactions" placeholder="ID, merchant, amount" />
              <Input label="Email" type="email" hint="We never share it." placeholder="name@company.com" />
              <Input label="Amount" defaultValue="-12" error="Amount must be positive." />
            </div>
          </Section>

          <Section title="Table">
            <div className="flex items-center gap-3">
              <DemoDataBadge />
              <span className="text-sm text-fg-3">Click a row to select it.</span>
            </div>
            <Table caption="Sample transactions (demo data)">
              <THead>
                <tr>
                  <Th>ID</Th>
                  <Th>Type</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Risk</Th>
                </tr>
              </THead>
              <TBody>
                {sampleRows.map((row) => (
                  <Tr key={row.id} selected={row.id === selectedRow} onClick={() => setSelectedRow(row.id)}>
                    <Td className="font-mono text-fg">{row.id}</Td>
                    <Td>{row.type}</Td>
                    <Td numeric>{row.amount}</Td>
                    <Td><RiskBadge level={row.risk} /></Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </Section>

          <Section title="Tabs">
            <Tabs
              label="Transaction detail"
              items={[
                { id: 'summary', label: 'Summary', content: 'Use ← → arrow keys to switch tabs.' },
                { id: 'signals', label: 'Signals', content: 'Balance drained to zero; full-amount cash-out.' },
                { id: 'audit', label: 'Audit trail', content: 'Screened 2 times by analysts.' },
              ]}
            />
          </Section>

          <Section title="Skeleton loader">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <div className="flex flex-col gap-3">
                  <Skeleton width="40%" height={14} />
                  <Skeleton height={36} />
                  <SkeletonText lines={3} />
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-3">
                  <Skeleton width={44} height={44} rounded="full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton width="70%" height={12} />
                    <Skeleton width="45%" height={12} />
                  </div>
                </div>
              </Card>
            </div>
          </Section>

          <Section title="Empty and error states">
            <div className="grid gap-4 md:grid-cols-2">
              <EmptyState
                icon={<Search size={28} />}
                title="No matching transactions"
                description="Try a different ID or clear the filters."
                action={<Button size="sm">Clear filters</Button>}
              />
              <ErrorState message="The transactions API did not respond." onRetry={() => {}} />
            </div>
          </Section>

          <Section title="Modal, drawer and toast">
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setModalOpen(true)}>Open modal</Button>
              <Button onClick={() => setDrawerOpen(true)}>Open drawer</Button>
            </div>
            <ToastDemo />
          </Section>
        </div>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Escalate this transaction?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setModalOpen(false)}>Escalate</Button>
            </>
          }
        >
          <p className="m-0">It will be added to the investigation queue. Press Esc or click outside to close.</p>
        </Modal>

        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="TX-0002">
          <div className="flex flex-col gap-4">
            <RiskBadge level="Critical" />
            <SkeletonText lines={4} label="Loading transaction details" />
          </div>
        </Drawer>
      </div>
    </ToastProvider>
  )
}
