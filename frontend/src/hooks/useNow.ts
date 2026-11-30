import { useEffect, useState } from 'react'

/**
 * The current time, refreshed every `ms` (default 30s), so texts like
 * "updated 20s ago" stay current. Reading Date.now() directly while
 * rendering is not allowed (renders must give the same result).
 */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(timer)
  }, [ms])
  return now
}
