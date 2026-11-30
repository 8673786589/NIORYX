import { useNow } from '../hooks/useNow'
import { Download, FileText, LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FraudBreakdown } from '../features/dashboard/FraudBreakdown'
import { RiskMix } from '../features/dashboard/RiskMix'
import { breakdown, formatAmount, kpis, relativeTime, riskMix } from '../features/dashboard/metrics'
import type { DataSourceKey } from '../features/data/dataSources'
import { downloadCsv, saveBlob } from '../features/pages/csv'
import { PageHeader, Stat } from '../features/pages/PageHeader'
import { evidenceService } from '../services/evidenceService'
import { investigationService } from '../services/investigationService'
import type { Risk, Transaction } from '../types/domain'
import type { Evidence } from '../types/evidence'
import type { Investigation, InvestigationStatus } from '../types/investigation'
import { Badge, Button, Card, EmptyState, ErrorState, RiskBadge, SkeletonText, Table, TBody, Td, Th, THead, Tr, cn, focusRing } from '../ui'

/*
 * Pages for account data (cases, evidence, server reports). They need a
 * signed-in account because the backend keeps this data per user.
 */

function SignedOut({ what, onSignIn }: { what: string; onSignIn: () => void }) {
  return (
    <EmptyState
      icon={<LockKeyhole size={28} />}
      title={`Sign in to see ${what}`}
      description="This data belongs to your NIORYX account, so it is not part of the public view."
      action={<Button variant="primary" onClick={onSignIn}>Sign in</Button>}
    />
  )
}

const priorityRisk = (p: string): Risk => (p === 'CRITICAL' ? 'Critical' : p === 'HIGH' ? 'High' : p === 'MEDIUM' ? 'Medium' : 'Low')

/** Loads the signed-in user's investigations. */
function useInvestigations(accessToken: string | null) {
  const [state, setState] = useState<{ token: string; list: Investigation[] | null; error: string | null } | null>(null)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    investigationService
      .getAll(accessToken)
      .then((list) => !cancelled && setState({ token: accessToken, list: Array.isArray(list) ? list : [], error: null }))
      .catch((e: unknown) => !cancelled && setState({ token: accessToken, list: null, error: e instanceof Error ? e.message : 'Unable to load cases.' }))
    return () => {
      cancelled = true
    }
  }, [accessToken])

  const current = state && state.token === accessToken ? state : null
  return { list: current?.list ?? null, error: current?.error ?? null, loading: Boolean(accessToken) && !current }
}

type AccountProps = {
  accessToken: string | null
  onSignIn: () => void
  liveTransactions: Transaction[]
  onSelectTransaction: (t: Transaction) => void
}

const statuses: Array<InvestigationStatus | 'ALL'> = ['ALL', 'OPEN', 'IN_PROGRESS', 'UNDER_REVIEW', 'CLOSED']

export function InvestigationsPage({ accessToken, onSignIn, liveTransactions, onSelectTransaction }: AccountProps) {
  const { list, error, loading } = useInvestigations(accessToken)
  const [status, setStatus] = useState<InvestigationStatus | 'ALL'>('ALL')
  const now = useNow()

  const shown = (list ?? []).filter((c) => status === 'ALL' || c.status === status)

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="Investigations" description="Your fraud investigation cases" />
      {!accessToken ? (
        <SignedOut what="your investigation cases" onSignIn={onSignIn} />
      ) : loading ? (
        <Card><SkeletonText lines={5} label="Loading cases" /></Card>
      ) : error ? (
        <ErrorState title="Cases unavailable" message={error} />
      ) : (
        <>
          <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Cases" value={list!.length} />
            <Stat label="Open" value={list!.filter((c) => c.status === 'OPEN').length} tone="signal" />
            <Stat label="Critical priority" value={list!.filter((c) => c.priority === 'CRITICAL').length} tone="critical" />
            <Stat label="Closed" value={list!.filter((c) => c.status === 'CLOSED').length} />
          </dl>

          <div role="group" aria-label="Filter by status" className="flex w-fit flex-wrap rounded-md border border-line bg-surface-1 p-1">
            {statuses.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={cn('h-8 cursor-pointer rounded-sm border-0 px-3 text-sm', status === s ? 'bg-surface-3 text-fg' : 'bg-transparent text-fg-3 hover:text-fg-2', focusRing)}
              >
                {s === 'ALL' ? 'All' : s.replace('_', ' ').toLowerCase()}
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <EmptyState
              title={list!.length ? 'No cases with this status' : 'No investigation cases yet'}
              description={list!.length ? 'Choose another status above.' : 'Cases you open on transactions will appear here.'}
            />
          ) : (
            <Table caption="Investigation cases">
              <THead>
                <tr>
                  <Th>Case</Th>
                  <Th>Priority</Th>
                  <Th>Status</Th>
                  <Th className="max-md:hidden">Transaction</Th>
                  <Th className="max-sm:hidden">Updated</Th>
                </tr>
              </THead>
              <TBody>
                {shown.map((c) => {
                  const tx = liveTransactions.find((t) => t.id === c.transaction_id)
                  return (
                    <Tr key={c.investigation_id}>
                      <Td className="max-w-72">
                        <span className="block truncate text-fg">{c.title}</span>
                        <span className="block truncate text-xs text-fg-3">{c.description}</span>
                      </Td>
                      <Td><RiskBadge level={priorityRisk(c.priority)} /></Td>
                      <Td><Badge tone={c.status === 'CLOSED' ? 'neutral' : 'signal'}>{c.status.replace('_', ' ')}</Badge></Td>
                      <Td className="max-md:hidden">
                        {tx ? (
                          <button type="button" onClick={() => onSelectTransaction(tx)} className={cn('cursor-pointer rounded-sm border-0 bg-transparent p-0 font-mono text-sm text-signal hover:underline', focusRing)}>
                            {c.transaction_id}
                          </button>
                        ) : (
                          <span className="font-mono text-sm">{c.transaction_id}</span>
                        )}
                      </Td>
                      <Td className="font-mono text-xs max-sm:hidden">{relativeTime(Date.parse(c.updated_at), now)}</Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
          )}
        </>
      )}
    </div>
  )
}

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`

export function EvidencePage({ accessToken, onSignIn }: AccountProps) {
  const { list, error, loading } = useInvestigations(accessToken)
  const [chosen, setChosen] = useState<string | null>(null)
  const caseId = chosen ?? list?.[0]?.investigation_id ?? null
  const [evidence, setEvidence] = useState<{ caseId: string; items: Evidence[] | null; error: string | null } | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken || !caseId) return
    let cancelled = false
    evidenceService
      .getForInvestigation(accessToken, caseId)
      .then((items) => !cancelled && setEvidence({ caseId, items, error: null }))
      .catch((e: unknown) => !cancelled && setEvidence({ caseId, items: null, error: e instanceof Error ? e.message : 'Unable to load evidence.' }))
    return () => {
      cancelled = true
    }
  }, [accessToken, caseId])

  const current = evidence?.caseId === caseId ? evidence : null

  const download = async (item: Evidence) => {
    setDownloadError(null)
    try {
      const response = await fetch(`/api/v1/evidence/${encodeURIComponent(item.evidence_id)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (!response.ok) throw new Error('The file could not be downloaded.')
      saveBlob(await response.blob(), item.file_name)
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : 'The file could not be downloaded.')
    }
  }

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader title="Evidence centre" description="Files attached to your investigation cases" />
      {!accessToken ? (
        <SignedOut what="case evidence" onSignIn={onSignIn} />
      ) : loading ? (
        <Card><SkeletonText lines={4} label="Loading cases" /></Card>
      ) : error ? (
        <ErrorState title="Cases unavailable" message={error} />
      ) : list!.length === 0 ? (
        <EmptyState title="No cases yet" description="Evidence is stored per investigation case. Open a case first." />
      ) : (
        <>
          <label className="flex max-w-xl flex-col gap-1.5 text-sm text-fg-2">
            Investigation case
            <select
              value={caseId ?? ''}
              onChange={(e) => setChosen(e.target.value)}
              className="h-11 rounded-md border border-line-strong bg-surface-2 px-3 font-sans text-base text-fg"
            >
              {list!.map((c) => (
                <option key={c.investigation_id} value={c.investigation_id}>{c.title}</option>
              ))}
            </select>
          </label>

          {downloadError && <p role="alert" className="m-0 text-sm text-danger">{downloadError}</p>}

          {!current ? (
            <Card><SkeletonText lines={3} label="Loading evidence" /></Card>
          ) : current.error ? (
            <ErrorState title="Evidence unavailable" message={current.error} />
          ) : current.items!.length === 0 ? (
            <EmptyState icon={<FileText size={28} />} title="No evidence for this case" description="Files uploaded to the case will appear here." />
          ) : (
            <Table caption="Evidence files">
              <THead>
                <tr>
                  <Th>Title</Th>
                  <Th className="max-md:hidden">Type</Th>
                  <Th className="max-sm:hidden">File</Th>
                  <Th className="text-right">Size</Th>
                  <Th><span className="sr-only">Download</span></Th>
                </tr>
              </THead>
              <TBody>
                {current.items!.map((item) => (
                  <Tr key={item.evidence_id}>
                    <Td className="max-w-72">
                      <span className="block truncate text-fg">{item.title}</span>
                      <span className="block truncate text-xs text-fg-3">{item.description}</span>
                    </Td>
                    <Td className="max-md:hidden"><Badge>{item.evidence_type.replace('_', ' ')}</Badge></Td>
                    <Td className="max-w-48 truncate font-mono text-xs max-sm:hidden">{item.file_name}</Td>
                    <Td numeric>{formatSize(item.file_size)}</Td>
                    <Td>
                      <Button size="sm" variant="ghost" aria-label={`Download ${item.file_name}`} onClick={() => void download(item)} icon={<Download size={14} aria-hidden="true" />}>
                        <span className="max-sm:sr-only">Download</span>
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </>
      )}
    </div>
  )
}

export function ReportsPage({
  source,
  transactions,
  accessToken,
  onSignIn,
}: {
  source: DataSourceKey
  transactions: Transaction[]
  accessToken: string | null
  onSignIn: () => void
}) {
  const k = kpis(transactions)
  const mix = riskMix(transactions)
  const groups = breakdown(transactions, (t) => t.category)
  const currency = transactions[0]?.currency ?? 'INR'
  const [risk, setRisk] = useState('')
  const [serverState, setServerState] = useState<'idle' | 'working' | 'error'>('idle')

  const serverExport = async () => {
    setServerState('working')
    try {
      const query = risk ? `?risk_level=${encodeURIComponent(risk)}` : ''
      const response = await fetch(`/api/v1/reports/transactions/export${query}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (!response.ok) throw new Error('Export failed')
      saveBlob(await response.blob(), `nioryx-server-report${risk ? `-${risk.toLowerCase()}` : ''}.csv`)
      setServerState('idle')
    } catch {
      setServerState('error')
    }
  }

  return (
    <div className="nx-ds flex flex-col gap-6 font-sans">
      <PageHeader
        title="Reports"
        description="Summary of the data you are viewing, ready to export"
        source={source}
        actions={
          <Button variant="primary" onClick={() => downloadCsv(transactions, `nioryx-${source}-report.csv`)} disabled={!transactions.length} icon={<Download size={15} aria-hidden="true" />}>
            Export this data (CSV)
          </Button>
        }
      />
      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Transactions" value={k.count.toLocaleString('en-IN')} />
        <Stat label={source === 'live' ? 'Flagged' : 'Labelled fraud'} value={k.flagged} tone={k.flagged ? 'critical' : undefined} />
        <Stat label="Volume" value={formatAmount(k.volume, currency, true)} />
        <Stat label="Flagged volume" value={formatAmount(k.flaggedVolume, currency, true)} />
      </dl>
      <div className="grid gap-4 lg:grid-cols-3">
        <RiskMix mix={mix} />
        <div className="min-w-0 lg:col-span-2">
          <FraudBreakdown title="By category" subtitle="Rows and flagged share per category" rows={groups} />
        </div>
      </div>

      <Card title="Server report" subtitle="Full CSV export generated by the NIORYX backend (live database only)">
        {!accessToken ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="m-0 text-sm text-fg-3">The server export includes every transaction your account can see.</p>
            <Button size="sm" onClick={onSignIn}>Sign in to export</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm text-fg-2">
              Risk level
              <select value={risk} onChange={(e) => setRisk(e.target.value)} className="h-10 rounded-md border border-line-strong bg-surface-2 px-2 font-sans text-sm text-fg">
                <option value="">All levels</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </label>
            <Button loading={serverState === 'working'} onClick={() => void serverExport()} icon={<Download size={14} aria-hidden="true" />}>
              Download server CSV
            </Button>
            {serverState === 'error' && <p role="alert" className="m-0 text-sm text-danger">The server export failed. Try again.</p>}
          </div>
        )}
      </Card>
    </div>
  )
}
