import type { Risk, Transaction } from '../../types/domain'

/*
 * Pure functions that turn the live transaction feed into dashboard
 * numbers. No fetching, no React: data in, numbers out.
 */

const DAY = 24 * 60 * 60 * 1000

export type RangeKey = '24h' | '7d' | '30d' | 'all'

export const ranges: Array<{ key: RangeKey; label: string; ms: number | null }> = [
  { key: '24h', label: '24h', ms: DAY },
  { key: '7d', label: '7 days', ms: 7 * DAY },
  { key: '30d', label: '30 days', ms: 30 * DAY },
  { key: 'all', label: 'All', ms: null },
]

export const riskLevels: Risk[] = ['Low', 'Medium', 'High', 'Critical']

export const timeOf = (t: Transaction) => (t.timestamp ? Date.parse(t.timestamp) : Number.NaN)

/** "Flagged" = High or Critical risk. */
export const isFlagged = (t: Transaction) => t.risk === 'High' || t.risk === 'Critical'

export function filterByRange(txs: Transaction[], range: RangeKey, now = Date.now()) {
  const ms = ranges.find((r) => r.key === range)?.ms
  if (!ms) return txs
  return txs.filter((t) => {
    const time = timeOf(t)
    return Number.isFinite(time) && time >= now - ms && time <= now + DAY
  })
}

export function kpis(txs: Transaction[]) {
  const flagged = txs.filter(isFlagged)
  const volume = txs.reduce((sum, t) => sum + t.amount, 0)
  return {
    count: txs.length,
    flagged: flagged.length,
    flaggedShare: txs.length ? flagged.length / txs.length : 0,
    avgScore: txs.length ? txs.reduce((sum, t) => sum + t.score, 0) / txs.length : 0,
    volume,
    flaggedVolume: flagged.reduce((sum, t) => sum + t.amount, 0),
  }
}

export function riskMix(txs: Transaction[]): Record<Risk, number> {
  const mix: Record<Risk, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 }
  for (const t of txs) mix[t.risk]++
  return mix
}

const startOfDay = (time: number) => {
  const d = new Date(time)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export type TrendPoint = { day: number; label: string; total: number; flagged: number }

/** One point per calendar day (local time), including empty days. Max 90 days. */
export function dailyTrend(txs: Transaction[], range: RangeKey, now = Date.now()): TrendPoint[] {
  const times = txs.map(timeOf).filter(Number.isFinite)
  const ms = ranges.find((r) => r.key === range)?.ms
  const end = startOfDay(ms ? now : times.length ? Math.max(...times) : now)
  let start = startOfDay(ms ? now - ms : times.length ? Math.min(...times) : now)
  if ((end - start) / DAY > 89) start = end - 89 * DAY

  const points = new Map<number, TrendPoint>()
  const format = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
  // Step by calendar day (setDate handles daylight-saving changes).
  for (const d = new Date(start); d.getTime() <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getTime()
    points.set(day, { day, label: format.format(day), total: 0, flagged: 0 })
  }

  for (const t of txs) {
    const time = timeOf(t)
    if (!Number.isFinite(time)) continue
    const point = points.get(startOfDay(time))
    if (!point) continue
    point.total++
    if (isFlagged(t)) point.flagged++
  }

  return [...points.values()]
}

export const heatDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const heatBuckets = ['00', '03', '06', '09', '12', '15', '18', '21'] // 3-hour blocks

export type HeatCell = { count: number; avgScore: number }

/** Weekday × 3-hour block: how many transactions, and their average risk. */
export function riskHeatmap(txs: Transaction[]) {
  const sums = heatDays.map(() => heatBuckets.map(() => ({ count: 0, score: 0 })))

  for (const t of txs) {
    const time = timeOf(t)
    if (!Number.isFinite(time)) continue
    const d = new Date(time)
    const row = (d.getDay() + 6) % 7 // Monday first
    const col = Math.floor(d.getHours() / 3)
    sums[row][col].count++
    sums[row][col].score += t.score
  }

  const cells: HeatCell[][] = sums.map((row) =>
    row.map(({ count, score }) => ({ count, avgScore: count ? score / count : 0 }))
  )
  const max = Math.max(1, ...cells.flat().map((c) => c.count))
  return { cells, max }
}

/** Same thresholds the transaction feed uses to name a level. */
export function levelForScore(score: number): Risk {
  return score >= 75 ? 'Critical' : score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low'
}

export function alertsFrom(txs: Transaction[], limit = 8) {
  return txs
    .filter(isFlagged)
    .sort((a, b) => (timeOf(b) || 0) - (timeOf(a) || 0))
    .slice(0, limit)
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(time: number, now = Date.now()) {
  if (!Number.isFinite(time)) return '—'
  const seconds = Math.round((time - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return relative.format(seconds, 'second')
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')
  return relative.format(Math.round(seconds / 86400), 'day')
}

export const inr = (amount: number, compact = false) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    notation: compact ? 'compact' : 'standard',
  }).format(amount)
