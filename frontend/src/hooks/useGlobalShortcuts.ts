import { useEffect, useEffectEvent } from 'react'

/**
 * App-wide keyboard shortcuts:
 * - Ctrl+K / Cmd+K toggles search
 * - Escape closes overlays
 */
export function useGlobalShortcuts({
  onToggleSearch,
  onEscape,
}: {
  onToggleSearch: () => void
  onEscape: () => void
}) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      onToggleSearch()
    }

    if (event.key === 'Escape') {
      onEscape()
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}
