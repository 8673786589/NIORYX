import { type Variants } from 'framer-motion'

export const pageVariants: Variants = {
  hidden: {
    opacity: 0,
    x: 46,
    y: 12,
    scale: 0.975,
    rotateY: -2.2,
    filter: 'blur(16px) brightness(.72)',
    clipPath: 'inset(0 0 0 11% round 18px)',
  },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    rotateY: 0,
    filter: 'blur(0px) brightness(1)',
    clipPath: 'inset(0 0 0 0 round 0px)',
    transition: {
      duration: 0.92,
      ease: [0.16, 1, 0.3, 1],
      opacity: { duration: 0.58 },
      filter: { duration: 0.72 },
      clipPath: { duration: 0.94, ease: [0.16, 1, 0.3, 1] },
    },
  },
  exit: {
    opacity: 0,
    x: -32,
    y: -6,
    scale: 0.982,
    rotateY: 1.8,
    filter: 'blur(13px) brightness(.62)',
    clipPath: 'inset(0 10% 0 0 round 18px)',
    transition: {
      duration: 0.42,
      ease: [0.7, 0, 0.84, 0],
    },
  },
}

export const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
}
