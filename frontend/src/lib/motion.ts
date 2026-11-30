import { type Variants } from 'framer-motion'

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

/**
 * Kept so existing pages still compile. It is now neutral: the shell's
 * pageTransition animates every page, so pages must not animate twice.
 * (The old version used blur + clip-path + 3D tilt for ~0.9s.)
 */
export const pageVariants: Variants = {
  hidden: {},
  visible: {},
  exit: {},
}

export const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
}
