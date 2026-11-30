/** Join class names, skipping empty values: cn('a', ok && 'b') */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

/** Shared keyboard focus ring: visible only for keyboard users. */
export const focusRing =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal'
