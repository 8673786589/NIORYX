import { Modal } from '../../ui'
import { shortcutGroups } from './shortcuts'

/** The "?" overlay: every keyboard shortcut in one place. */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <div className="nx-ds flex flex-col gap-5 font-sans">
        {shortcutGroups.map((group) => (
          <section key={group.title}>
            <h3 className="m-0 mb-2 font-mono text-xs tracking-wider text-fg-3 uppercase">{group.title}</h3>
            <dl className="m-0 flex flex-col gap-1.5">
              {group.items.map((item) => (
                <div key={item.label + item.keys.join()} className="flex items-center justify-between gap-4">
                  <dt className="text-sm text-fg-2">{item.label}</dt>
                  <dd className="m-0 flex gap-1">
                    {item.keys.map((k, i) => (
                      <kbd key={i} className="min-w-6 rounded-sm border border-line-strong bg-surface-2 px-1.5 text-center font-mono text-xs text-fg">
                        {k}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p className="m-0 text-xs text-fg-3">Single-key shortcuts are ignored while you type in a text box.</p>
      </div>
    </Modal>
  )
}
