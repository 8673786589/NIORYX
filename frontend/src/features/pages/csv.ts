import type { Transaction } from '../../types/domain'

/** Saves a file the browser has in memory (e.g. a CSV or a downloaded blob). */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Turns transactions into a CSV file and downloads it. */
export function downloadCsv(rows: Transaction[], filename: string) {
  const header = ['id', 'account', 'counterparty', 'amount', 'currency', 'category', 'location', 'time', 'risk', 'score', 'source', 'reasons']
  // Quote every value; double any quotes inside it (CSV rule).
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = rows.map((t) =>
    [t.id, t.account, t.merchant, t.amount, t.currency, t.category, t.location, t.timestamp ?? t.time, t.risk, t.score, t.sourceLabel, (t.reasons ?? []).join('; ')]
      .map(escape)
      .join(',')
  )
  saveBlob(new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }), filename)
}
