import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FraudAuditListResponse, FraudAuditRecord, FraudScreenResult, Transaction } from '../types/domain'
import { money } from '../utils/money'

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

  return (
    <AnimatePresence>
      {transaction && (
        <>
          <motion.div
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="transaction-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
          >
            <div className="drawer-header">
              <div>
                <span className="panel-eyebrow">
                  TRANSACTION RECORD
                </span>
                <h2>Transaction intelligence</h2>
              </div>

              <button
                className="icon-button"
                onClick={onClose}
                aria-label="Close transaction drawer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-reference">
              <span>REFERENCE ID</span>
              <strong>{transaction.id}</strong>
            </div>

            <div className="drawer-details">
              <div>
                <span>Merchant</span>
                <strong>{transaction.merchant}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{transaction.category}</strong>
              </div>

              <div>
                <span>Amount</span>
                <strong>{money(transaction.amount)}</strong>
              </div>

              <div>
                <span>Location</span>
                <strong>{transaction.location}</strong>
              </div>

              <div>
                <span>Recorded time</span>
                <strong>{transaction.time}</strong>
              </div>

              <div>
                <span>Data environment</span>
                <strong>{transaction.sourceLabel ?? 'NIORYX database'}</strong>
              </div>
            </div>

            {isDataset ? (
              <div className="drawer-screening-section">
                <div className="panel-eyebrow">DATASET LABEL</div>
                <h3>{transaction.risk === 'Critical' ? 'Labelled as fraud' : 'Not labelled as fraud'}</h3>
                {transaction.reasons?.length ? (
                  <ul>
                    {transaction.reasons.map((reason, index) => (
                      <li key={index}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
                <p className="workspace-disclaimer">
                  This row comes from a built-in research dataset, not the NIORYX
                  database. Its label is the dataset&apos;s ground truth, so it
                  cannot be screened or audited here.
                </p>
              </div>
            ) : (
            <>
            <div className="drawer-screening-section">
              <div className="panel-eyebrow">
                FRAUD INTELLIGENCE ASSESSMENT
              </div>

              <button
                className="primary-button drawer-action"
                onClick={() => void screenTransaction()}
                disabled={screening}
              >
                {screening
                  ? 'SCREENING TRANSACTION...'
                  : 'RUN FRAUD SCREENING'}
                <ArrowRight size={15} />
              </button>

              {screenError && (
                <div role="alert" className="workspace-disclaimer">
                  <AlertTriangle size={14} />
                  {screenError}
                </div>
              )}

              {screenResult && (
                <div className="screen-result">
                  <div className="drawer-reference">
                    <span>ASSESSMENT SCORE</span>
                    <strong>
                      {screenResult.risk_score} / 100
                    </strong>
                  </div>

                  <div className="drawer-details">
                    <div>
                      <span>Risk level</span>
                      <strong>{screenResult.risk_level}</strong>
                    </div>

                    <div>
                      <span>Engine version</span>
                      <strong>{screenResult.engine_version}</strong>
                    </div>

                    {screenResult.audit_id && (
                      <div>
                        <span>Audit ID</span>
                        <strong>{screenResult.audit_id}</strong>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="panel-eyebrow">
                      ASSESSMENT REASONS
                    </span>

                    {screenResult.reasons?.length ? (
                      <ul>
                        {screenResult.reasons.map(
                          (reason, index) => (
                            <li key={index}>{reason}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p>No assessment reasons returned.</p>
                    )}
                  </div>

                  <p className="workspace-disclaimer">
                    {screenResult.disclaimer ||
                      'Rule-based risk assessment, not a calibrated probability of fraud.'}
                  </p>
                </div>
              )}
            </div>

            {/* PACKAGE 6: AUDIT HISTORY */}

            <section className="drawer-screening-section">
              <div className="panel-eyebrow">
                FRAUD INTELLIGENCE / AUDIT TRAIL
              </div>

              <h3>Screening history</h3>

              <p>
                Historical assessments recorded for this transaction.
              </p>

              {auditLoading && (
                <div className="workspace-disclaimer">
                  <RefreshCw size={14} />
                  Loading audit history...
                </div>
              )}

              {auditError && (
                <div role="alert" className="workspace-disclaimer">
                  <AlertTriangle size={14} />
                  {auditError}
                </div>
              )}

              {!auditLoading &&
                !auditError &&
                auditHistory.length === 0 && (
                  <div className="workspace-disclaimer">
                    No audit records found for this transaction.
                  </div>
                )}

              {auditHistory.map((audit, index) => (
                <div
                  className="screen-result"
                  key={audit.audit_id}
                  style={{ marginTop: 14 }}
                >
                  <div className="drawer-reference">
                    <span>
                      ASSESSMENT {index + 1}
                    </span>
                    <strong>
                      {audit.risk_score} / 100
                    </strong>
                  </div>

                  <div className="drawer-details">
                    <div>
                      <span>Risk level</span>
                      <strong>{audit.risk_level}</strong>
                    </div>

                    <div>
                      <span>Engine version</span>
                      <strong>{audit.engine_version}</strong>
                    </div>

                    <div>
                      <span>Recorded</span>
                      <strong>
                        {formatAuditDate(audit.analyzed_at)}
                      </strong>
                    </div>
                  </div>

                  <button
                    className="outline-button"
                    onClick={() =>
                      void loadAuditDetail(audit.audit_id)
                    }
                    disabled={auditDetailLoading}
                  >
                    {auditDetailLoading
                      ? 'LOADING AUDIT...'
                      : 'VIEW FULL AUDIT'}
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </section>

            {/* FULL AUDIT DETAIL */}

            {selectedAudit && (
              <section className="screen-result">
                <div className="panel-eyebrow">
                  FULL AUDIT RECORD
                </div>

                <div className="drawer-reference">
                  <span>RISK SCORE</span>
                  <strong>
                    {selectedAudit.risk_score} / 100
                  </strong>
                </div>

                <div className="drawer-details">
                  <div>
                    <span>Audit ID</span>
                    <strong>{selectedAudit.audit_id}</strong>
                  </div>

                  <div>
                    <span>Transaction ID</span>
                    <strong>{selectedAudit.transaction_id}</strong>
                  </div>

                  <div>
                    <span>Risk level</span>
                    <strong>{selectedAudit.risk_level}</strong>
                  </div>

                  <div>
                    <span>Engine version</span>
                    <strong>{selectedAudit.engine_version}</strong>
                  </div>

                  <div>
                    <span>Analysis time</span>
                    <strong>
                      {formatAuditDate(selectedAudit.analyzed_at)}
                    </strong>
                  </div>
                </div>

                <div>
                  <span className="panel-eyebrow">
                    RECORDED REASONS
                  </span>

                  {selectedAudit.reasons?.length ? (
                    <ul>
                      {selectedAudit.reasons.map(
                        (reason, index) => (
                          <li key={index}>{reason}</li>
                        )
                      )}
                    </ul>
                  ) : (
                    <p>No recorded reasons.</p>
                  )}
                </div>

                <div style={{ marginTop: 20 }}>
                  <span className="panel-eyebrow">
                    RISK FACTORS
                  </span>

                  <pre
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      overflowX: 'auto',
                      fontSize: 11,
                      lineHeight: 1.6,
                      padding: 14,
                      borderRadius: 8,
                      background: 'rgba(10,12,15,0.75)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {JSON.stringify(
                      selectedAudit.risk_factors,
                      null,
                      2
                    )}
                  </pre>
                </div>

                <button
                  className="outline-button"
                  onClick={() => setSelectedAudit(null)}
                >
                  CLOSE AUDIT DETAIL
                </button>
              </section>
            )}
            </>
            )}

            <div className="drawer-notice">
              <AlertTriangle size={16} />
              <p>
                NIORYX risk scores are indicators generated by a
                rule-based engine. They are not calibrated fraud
                probabilities or automatic financial decisions.
              </p>
            </div>

            <button
              className="primary-button drawer-action"
              onClick={onClose}
            >
              CLOSE RECORD <ArrowRight size={15} />
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
