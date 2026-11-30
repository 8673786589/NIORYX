/** "G then <key>" jumps to a page. One list drives the handler AND the help overlay. */
export const goShortcuts: Array<{ key: string; page: string }> = [
  { key: 'o', page: 'Overview' },
  { key: 't', page: 'Transactions' },
  { key: 'a', page: 'Risk monitoring' },
  { key: 'n', page: 'Entity network' },
  { key: 'd', page: 'Dataset Intelligence' },
  { key: 'i', page: 'Investigations' },
  { key: 'r', page: 'Reports' },
]

export const shortcutGroups: Array<{ title: string; items: Array<{ keys: string[]; label: string }> }> = [
  {
    title: 'General',
    items: [
      { keys: ['Ctrl', 'K'], label: 'Open command palette' },
      { keys: ['/'], label: 'Open command palette' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close panel, drawer or dialog' },
      { keys: ['Shift', 'R'], label: 'Refresh data' },
    ],
  },
  {
    title: 'Go to',
    items: goShortcuts.map((s) => ({ keys: ['G', s.key.toUpperCase()], label: s.page })),
  },
  {
    title: 'In the command palette',
    items: [
      { keys: ['↑', '↓'], label: 'Move through results' },
      { keys: ['Enter'], label: 'Open the highlighted result' },
    ],
  },
]
