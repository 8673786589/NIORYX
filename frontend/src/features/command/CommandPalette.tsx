import { Briefcase, CornerDownLeft, Search, Wallet } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { investigationService } from '../../services/investigationService'
import type { Investigation } from '../../types/investigation'
import type { Transaction } from '../../types/domain'
import { RiskBadge, cn } from '../../ui'
import { formatAmount } from '../dashboard/metrics'

export type Command = {
  id: string
  group: 'Pages' | 'Actions'
  label: string
  hint?: string
  /** Extra words that should match (synonyms). */
  keywords?: string
  icon?: ReactNode
  shortcut?: string
  run: () => void
}

type Item = {
  id: string
  group: string
  label: string
  hint?: string
  icon?: ReactNode
  shortcut?: string
  badge?: ReactNode
  disabled?: boolean
  run: () => void
}

const words = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean)
const matchesAll = (text: string, terms: string[]) => terms.every((w) => text.includes(w))

/**
 * Ctrl+K command palette: jump to pages, run actions, search transactions
 * in the active data source and (when signed in) investigation cases.
 * Keyboard: type to filter, ↑ ↓ to move, Enter to run, Esc to close.
 */
export function CommandPalette({
  open,
  onClose,
  commands,
  transactions,
  sourceLabel,
  accessToken,
  onOpenTransaction,
  onOpenCase,
  onSignIn,
}: {
  open: boolean
  onClose: () => void
  commands: Command[]
  transactions: Transaction[]
  sourceLabel: string
  accessToken: string | null
  onOpenTransaction: (t: Transaction) => void
  onOpenCase: (c: Investigation) => void
  onSignIn: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label="Command palette"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="nx-ds mx-auto mt-[12vh] w-[min(92vw,40rem)] overflow-hidden rounded-xl border border-line-strong bg-surface-1 p-0 font-sans text-fg shadow-overlay backdrop:bg-ink/75 backdrop:backdrop-blur-sm open:animate-modal-in"
    >
      {/* Mounted only while open, so it starts fresh every time. */}
      {open && (
        <PaletteBody
          onClose={onClose}
          commands={commands}
          transactions={transactions}
          sourceLabel={sourceLabel}
          accessToken={accessToken}
          onOpenTransaction={onOpenTransaction}
          onOpenCase={onOpenCase}
          onSignIn={onSignIn}
        />
      )}
    </dialog>
  )
}

function PaletteBody({
  onClose,
  commands,
  transactions,
  sourceLabel,
  accessToken,
  onOpenTransaction,
  onOpenCase,
  onSignIn,
}: Omit<Parameters<typeof CommandPalette>[0], 'open'>) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [cases, setCases] = useState<Investigation[] | null>(null)
  const [casesError, setCasesError] = useState(false)
  const listId = useId()
  const listRef = useRef<HTMLUListElement>(null)

  // Investigation cases need an account; load them once per opening.
  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    investigationService
      .getAll(accessToken)
      .then((list) => !cancelled && setCases(Array.isArray(list) ? list : []))
      .catch(() => !cancelled && setCasesError(true))
    return () => {
      cancelled = true
    }
  }, [accessToken])

  const items = useMemo<Item[]>(() => {
    const terms = words(query)
    const run = (fn: () => void) => () => {
      onClose()
      fn()
    }

    const fixed = commands
      .filter((c) => matchesAll(`${c.label} ${c.hint ?? ''} ${c.keywords ?? ''} ${c.group}`.toLowerCase(), terms))
      .map<Item>((c) => ({ ...c, run: run(c.run) }))

    if (terms.length === 0) return fixed

    const tx = transactions
      .filter((t) => matchesAll(`${t.id} ${t.merchant} ${t.account ?? ''} ${t.location} ${t.category}`.toLowerCase(), terms))
      .slice(0, 8)
      .map<Item>((t) => ({
        id: `tx-${t.id}`,
        group: `Transactions · ${sourceLabel}`,
        label: `${t.id} · ${t.merchant}`,
        hint: `${formatAmount(t.amount, t.currency)} · ${t.location}`,
        icon: <Wallet size={16} />,
        badge: <RiskBadge level={t.risk} />,
        run: run(() => onOpenTransaction(t)),
      }))

    let caseItems: Item[]
    if (!accessToken) {
      caseItems = [{ id: 'cases-signin', group: 'Cases', label: 'Sign in to search investigation cases', icon: <Briefcase size={16} />, run: run(onSignIn) }]
    } else if (casesError) {
      caseItems = [{ id: 'cases-error', group: 'Cases', label: 'Cases could not be loaded', disabled: true, icon: <Briefcase size={16} />, run: () => {} }]
    } else {
      caseItems = (cases ?? [])
        .filter((c) => matchesAll(`${c.investigation_id} ${c.title} ${c.transaction_id} ${c.status} ${c.priority}`.toLowerCase(), terms))
        .slice(0, 6)
        .map<Item>((c) => ({
          id: `case-${c.investigation_id}`,
          group: 'Cases',
          label: c.title,
          hint: `${c.status.replace('_', ' ')} · ${c.priority} · ${c.transaction_id}`,
          icon: <Briefcase size={16} />,
          run: run(() => onOpenCase(c)),
        }))
    }

    return [...fixed, ...tx, ...caseItems]
  }, [query, commands, transactions, sourceLabel, accessToken, cases, casesError, onClose, onOpenTransaction, onOpenCase, onSignIn])

  const index = Math.min(active, Math.max(0, items.length - 1))
  const current = items[index]

  // Keep the highlighted option visible while moving with the keyboard.
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [index])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((index + step + items.length) % Math.max(1, items.length))
    } else if (event.key === 'Enter' && current && !current.disabled) {
      event.preventDefault()
      current.run()
    }
  }

  // A group heading goes above the first item of each group.
  const rows = items.map((item, i) => ({
    item,
    heading: i === 0 || items[i - 1].group !== item.group ? item.group : null,
  }))

  return (
    <div className="flex max-h-[70vh] flex-col">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} aria-hidden="true" className="shrink-0 text-fg-3" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={current ? `${listId}-${current.id}` : undefined}
          aria-autocomplete="list"
          aria-label="Search pages, actions, transactions and cases"
          placeholder="Search pages, actions, transactions, cases…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 border-0 bg-transparent font-sans text-md text-fg outline-none placeholder:text-fg-3"
        />
        <kbd className="hidden rounded-sm border border-line px-1.5 font-mono text-xs text-fg-3 sm:inline">Esc</kbd>
      </div>

      <ul ref={listRef} id={listId} role="listbox" aria-label="Results" className="m-0 flex-1 list-none overflow-y-auto p-2">
        {items.length === 0 && (
          <li role="presentation" className="px-3 py-8 text-center text-sm text-fg-3">
            No results for “{query}”.
          </li>
        )}
        {rows.map(({ item, heading }, i) => {
          const selected = i === index
          return (
            <li key={item.id} role="presentation">
              {heading && (
                <p role="presentation" className="m-0 px-3 pt-3 pb-1 font-mono text-xs tracking-wider text-fg-3 uppercase">
                  {heading}
                </p>
              )}
              <div
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={selected}
                aria-disabled={item.disabled || undefined}
                onMouseMove={() => setActive(i)}
                onClick={() => !item.disabled && item.run()}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5',
                  selected ? 'bg-surface-3 text-fg' : 'text-fg-2',
                  item.disabled && 'cursor-default opacity-60'
                )}
              >
                <span aria-hidden="true" className={selected ? 'text-signal' : 'text-fg-3'}>{item.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base">{item.label}</span>
                  {item.hint && <span className="block truncate text-xs text-fg-3">{item.hint}</span>}
                </span>
                {item.badge}
                {item.shortcut && <kbd className="hidden rounded-sm border border-line px-1.5 font-mono text-xs text-fg-3 sm:inline">{item.shortcut}</kbd>}
                {selected && <CornerDownLeft size={14} aria-hidden="true" className="text-fg-3" />}
              </div>
            </li>
          )
        })}
      </ul>

      <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2 font-mono text-xs text-fg-3">
        <span>↑ ↓ move</span>
        <span>Enter open</span>
        <span>Esc close</span>
        <span className="ml-auto">? all shortcuts</span>
      </p>
    </div>
  )
}
