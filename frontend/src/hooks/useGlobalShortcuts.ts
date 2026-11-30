import { useEffect, useEffectEvent, useRef } from 'react'
import { goShortcuts } from '../features/command/shortcuts'

/** True while the user is typing (single-key shortcuts must not fire then). */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/**
 * App-wide keyboard shortcuts (the full list lives in features/command/shortcuts.ts):
 * Ctrl/Cmd+K or "/" palette · "?" help · "G then key" go to page ·
 * Shift+R refresh · Esc close.
 */
export function useGlobalShortcuts({
  onPalette,
  onHelp,
  onGo,
  onRefresh,
  onEscape,
  enabled = true,
}: {
  onPalette: () => void
  onHelp: () => void
  onGo: (page: string) => void
  onRefresh: () => void
  onEscape: () => void
  /** Off during the intro / sign-in screens. */
  enabled?: boolean
}) {
  const waitingForGo = useRef(0)

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (!enabled) return

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      onPalette()
      return
    }

    if (event.key === 'Escape') {
      onEscape()
      return
    }

    // Everything below is a single key: skip while typing, with modifiers,
    // or while a dialog (palette, help, drawer) is open.
    if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
    if (document.querySelector('dialog[open]')) return

    if (Date.now() < waitingForGo.current) {
      waitingForGo.current = 0
      const target = goShortcuts.find((s) => s.key === event.key.toLowerCase())
      if (target) {
        event.preventDefault()
        onGo(target.page)
      }
      return
    }

    if (event.key === '?') {
      event.preventDefault()
      onHelp()
    } else if (event.key === '/') {
      event.preventDefault()
      onPalette()
    } else if (event.key === 'R' && event.shiftKey) {
      event.preventDefault()
      onRefresh()
    } else if (event.key.toLowerCase() === 'g' && !event.shiftKey) {
      // Second key must follow within 1.2 seconds.
      waitingForGo.current = Date.now() + 1200
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}
