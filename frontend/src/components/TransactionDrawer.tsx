import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatAmount } from '../features/dashboard/metrics'
import type { FraudAuditListResponse, FraudAuditRecord, FraudScreenResult, Risk, Transaction } from '../types/domain'
import { Badge, Button, Drawer, RiskBadge, SkeletonText, Tabs } from '../ui'

export function TransactionDrawer({
  transaction,
  onClose,
  accessToken,
  onScreenComplete,
}: {
  transaction: Transaction | null
  onClose: () => void
  accessToken: string | null
  onScreenComplete: (result: FraudScreenResult) => void
}) {
  const [screening, setScreening] = useState(false)
  const [screenError, setScreenError] = useState('')
  const [screenResult, setScreenResult] =
    useState<FraudScreenResult | null>(null)

  const [auditHistory, setAuditHistory] =
    useState<FraudAuditRecord[]>([])
  const [auditLoading, setAuditLoading] = useState(false)
  const [auditError, setAuditError] = useState('')
  const [selectedAudit, setSelectedAudit] =
    useState<FraudAuditRecord | null>(null)
  const [auditDetailLoading, setAuditDetailLoading] =
    useState(false)

  const transactionId = transaction?.id
  // Research-dataset rows are not in the NIORYX database: they carry a
  // ground-truth fraud label instead, and cannot be screened or audited.
  const isDataset = transaction?.source === 'dataset'

  // Reset the drawer when a different transaction is opened.
  // Done during render (not in an effect) to avoid an extra render pass.
  const [shownTransactionId, setShownTransactionId] = useState(transactionId)
  if (shownTransactionId !== transactionId) {
    setShownTransactionId(transactionId)
    setScreenError('')
    setScreenResult(null)
    setSelectedAudit(null)
    setAuditError('')
    setAuditHistory([])
  }

  useEffect(() => {
    if (!transactionId || !accessToken || isDataset) return

    const controller = new AbortController()

    const loadAuditHistory = async () => {
      setAuditLoading(true)
      setAuditError('')

      try {
        const response = await fetch(
          `/api/v1/fraud-detection/audits?transaction_id=${encodeURIComponent(transactionId)}&limit=50`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            signal: controller.signal,
          }
        )

        const payload = await response.json()

        if (!response.ok) {
          throw new Error(
            payload?.detail ||
            payload?.error?.message ||
            'Unable to load audit history.'
          )
        }

        const data = payload as FraudAuditListResponse

        setAuditHistory(
          Array.isArray(data.audits) ? data.audits : []
        )
      } catch (error) {
        if (!controller.signal.aborted) {
          setAuditError(
            error instanceof Error
              ? error.message
              : 'Unable to load audit history.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setAuditLoading(false)
        }
      }
    }

    void loadAuditHistory()

    return () => controller.abort()
  }, [transactionId, accessToken, isDataset])

  const screenTransaction = async () => {
    if (!transaction || screening) return

    // Viewing is public; running a screening is an account action.
    if (!accessToken) {
      setScreenError('Sign in to run fraud screening on this transaction.')
      return
    }

    setScreening(true)
    setScreenError('')
    setScreenResult(null)

    try {
      const response = await fetch(
        `/api/v1/fraud-detection-workflow/screen/${encodeURIComponent(transaction.id)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      )

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(
          payload?.detail ||
          payload?.error?.message ||
          'Fraud screening failed.'
        )
      }

      const result = payload as FraudScreenResult

      setScreenResult(result)
      onScreenComplete(result)

      // Refresh audit history after a new screening
      try {
        const auditResponse = await fetch(
          `/api/v1/fraud-detection/audits?transaction_id=${encodeURIComponent(transaction.id)}&limit=50`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        )

        if (auditResponse.ok) {
          const auditPayload =
            await auditResponse.json() as FraudAuditListResponse

          setAuditHistory(
            Array.isArray(auditPayload.audits)
              ? auditPayload.audits
              : []
          )
        }
      } catch {
        // Screening succeeded; history refresh is secondary.
      }
    } catch (error) {
      setScreenError(
        error instanceof Error
          ? error.message
          : 'Unable to screen transaction.'
      )
    } finally {
      setScreening(false)
    }
  }

  const loadAuditDetail = async (auditId: string) => {
    if (auditDetailLoading || !accessToken) return

    setAuditDetailLoading(true)
    setAuditError('')

    try {
      const response = await fetch(
        `/api/v1/fraud-detection/audits/${encodeURIComponent(auditId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      )

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(
          payload?.detail ||
          payload?.error?.message ||
          'Unable to load audit details.'
        )
      }

      setSelectedAudit(payload as FraudAuditRecord)
    } catch (error) {
      setAuditError(
        error instanceof Error
          ? error.message
          : 'Unable to load audit details.'
      )
    } finally {
      setAuditDetailLoading(false)
    }
  }

  const formatAuditDate = (value: string) => {
    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString()
  }

  const levelToRisk = (level: string): Risk => {
    const l = level.toUpperCase()
    return l === 'CRITICAL' ? 'Critical' : l === 'HIGH' ? 'High' : l === 'MEDIUM' ? 'Medium' : 'Low'
  }

  const t = transaction

  return (
    <Drawer open={Boolean(t)} onClose={onClose} title={t ? `Transaction ${t.id}` : 'Transaction'}>
      {t && (
        // key: opening another transaction starts fresh on the Details tab.
        <div key={t.id} className="nx-ds flex flex-col gap-5 font-sans">
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge level={t.risk} />
            {isDataset ? <Badge tone="info">Research dataset</Badge> : <Badge tone="signal">Live</Badge>}
            {!isDataset && <span className="font-mono text-xs text-fg-3">Score {t.score} / 100</span>}
          </div>

          <p className="m-0 font-display text-3xl text-fg tabular-nums">
            {formatAmount(t.amount, t.currency)}
          </p>

          <Tabs
            label="Transaction sections"
            items={[
              {
                id: 'details',
                label: 'Details',
                content: (
                  <div className="flex flex-col gap-4">
                    <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      {[
                        ['Counterparty', t.merchant],
                        ['Account', t.account ?? '—'],
                        ['Type / category', t.category],
                        ['Location', t.location],
                        ['Time', t.time],
                        ['Source', t.sourceLabel ?? 'NIORYX database'],
                      ].map(([label, value]) => (
                        <div key={label} className="min-w-0">
                          <dt className="text-xs text-fg-3">{label}</dt>
                          <dd className="m-0 truncate text-fg" title={value}>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <div>
                      <p className="m-0 mb-2 text-xs text-fg-3">{isDataset ? 'Dataset label and facts' : 'Why it was scored this way'}</p>
                      {t.reasons?.length ? (
                        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                          {t.reasons.map((reason, i) => (
                            <li key={i} className="flex gap-2 text-sm text-fg-2">
                              <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-signal" />
                              {reason}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="m-0 text-sm text-fg-3">No reasons recorded.</p>
                      )}
                    </div>
                  </div>
                ),
              },
              {
                id: 'screening',
                label: 'Screening',
                content: isDataset ? (
                  <p className="m-0 text-sm text-fg-2">
                    This row comes from a built-in research dataset, not the NIORYX database. Its label is the
                    dataset&apos;s ground truth, so it cannot be screened here.
                  </p>
                ) : (
                  <div className="flex flex-col gap-4">
                    <p className="m-0 text-sm text-fg-2">Run the rule-based risk engine on this transaction again and record an audit.</p>
                    <Button variant="primary" loading={screening} onClick={() => void screenTransaction()} icon={<ShieldCheck size={16} aria-hidden="true" />}>
                      {screening ? 'Screening…' : accessToken ? 'Run fraud screening' : 'Sign in to screen'}
                    </Button>
                    {screenError && (
                      <p role="alert" className="m-0 rounded-md border border-danger/35 bg-danger/5 px-3 py-2 text-sm text-fg-2">
                        {screenError}
                      </p>
                    )}
                    {screenResult && (
                      <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface-2 p-4" role="status">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-2xl text-fg tabular-nums">{screenResult.risk_score} / 100</span>
                          <RiskBadge level={levelToRisk(screenResult.risk_level)} />
                        </div>
                        <p className="m-0 font-mono text-xs text-fg-3">
                          Engine {screenResult.engine_version}{screenResult.audit_id ? ` · audit ${screenResult.audit_id}` : ''}
                        </p>
                        {screenResult.reasons?.length ? (
                          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-fg-2">
                            {screenResult.reasons.map((reason, i) => <li key={i}>{reason}</li>)}
                          </ul>
                        ) : (
                          <p className="m-0 text-sm text-fg-3">No assessment reasons returned.</p>
                        )}
                        <p className="m-0 text-xs text-fg-3">
                          {screenResult.disclaimer || 'Rule-based risk assessment, not a calibrated probability of fraud.'}
                        </p>
                      </div>
                    )}
                  </div>
                ),
              },
              {
                id: 'audit',
                label: 'Audit trail',
                content: isDataset ? (
                  <p className="m-0 text-sm text-fg-2">Research dataset rows have no audit trail.</p>
                ) : !accessToken ? (
                  <p className="m-0 text-sm text-fg-2">Sign in to see this transaction&apos;s screening history.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {auditLoading && <SkeletonText lines={3} label="Loading audit history" />}
                    {auditError && <p role="alert" className="m-0 text-sm text-danger">{auditError}</p>}
                    {!auditLoading && !auditError && auditHistory.length === 0 && (
                      <p className="m-0 text-sm text-fg-3">No screenings recorded yet.</p>
                    )}
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {auditHistory.map((audit) => (
                        <li key={audit.audit_id} className="rounded-lg border border-line bg-surface-2 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-sm text-fg tabular-nums">{audit.risk_score} / 100</span>
                            <RiskBadge level={levelToRisk(audit.risk_level)} />
                          </div>
                          <p className="m-0 mt-1 font-mono text-xs text-fg-3">
                            {formatAuditDate(audit.analyzed_at)} · engine {audit.engine_version}
                          </p>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="mt-2 -ml-2"
                            loading={auditDetailLoading && selectedAudit?.audit_id !== audit.audit_id}
                            onClick={() => void loadAuditDetail(audit.audit_id)}
                          >
                            View full audit
                          </Button>
                        </li>
                      ))}
                    </ul>
                    {selectedAudit && (
                      <section aria-label="Full audit record" className="flex flex-col gap-3 rounded-lg border border-signal/30 bg-surface-2 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="m-0 font-mono text-xs text-fg-3">Audit {selectedAudit.audit_id}</p>
                          <Button size="sm" variant="ghost" onClick={() => setSelectedAudit(null)}>Close</Button>
                        </div>
                        {selectedAudit.reasons?.length ? (
                          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-fg-2">
                            {selectedAudit.reasons.map((reason, i) => <li key={i}>{reason}</li>)}
                          </ul>
                        ) : null}
                        <pre className="m-0 max-h-56 overflow-auto rounded-md bg-ink p-3 font-mono text-xs text-fg-2">
                          {JSON.stringify(selectedAudit.risk_factors, null, 2)}
                        </pre>
                      </section>
                    )}
                  </div>
                ),
              },
            ]}
          />

          <p className="m-0 flex gap-2 rounded-md bg-surface-2 p-3 text-xs text-fg-3">
            <AlertTriangle size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            NIORYX risk scores are indicators from a rule-based engine, not calibrated fraud probabilities or automatic financial decisions.
          </p>
        </div>
      )}
    </Drawer>
  )
}