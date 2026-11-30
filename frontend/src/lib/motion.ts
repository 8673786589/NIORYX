const easeOut = [0.16, 1, 0.3, 1] as const

/**
 * Page transition used by the app shell (one per page change):
 * a short, calm fade + rise. Turned off automatically when the OS
 * "reduce motion" setting is on (see <MotionConfig reducedMotion="user">).
 */
export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: easeOut } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
}
