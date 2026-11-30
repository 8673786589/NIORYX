import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn, focusRing } from './cn'

export type TabItem = { id: string; label: string; content: ReactNode }

/**
 * Accessible tabs (WAI-ARIA pattern): Tab moves into the tab list,
 * Left/Right arrows switch tabs, Home/End jump to first/last.
 */
export function Tabs({
  items,
  value,
  onChange,
  label,
}: {
  items: TabItem[]
  /** Controlled mode: pass value + onChange. Otherwise it manages itself. */
  value?: string
  onChange?: (id: string) => void
  /** Name of the tab group for screen readers. */
  label: string
}) {
  const [internal, setInternal] = useState(items[0]?.id)
  const active = value ?? internal
  const baseId = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const select = (index: number) => {
    const item = items[index]
    if (!item) return
    setInternal(item.id)
    onChange?.(item.id)
    tabRefs.current[index]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null
    if (next === null) return
    event.preventDefault()
    select(next)
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
        {items.map((item, index) => {
          const selected = item.id === active
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                '-mb-px h-11 cursor-pointer border-0 border-b-2 bg-transparent px-4 font-sans text-base whitespace-nowrap',
                'transition-colors duration-(--duration-fast)',
                selected ? 'border-signal text-fg' : 'border-transparent text-fg-3 hover:text-fg-2',
                focusRing
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className={cn('pt-4 text-fg-2', focusRing)}
        >
          {item.content}
        </div>
      ))}
    </div>
  )
}
