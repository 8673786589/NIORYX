import { motion } from 'framer-motion'

/* ---------------- EMBLEM ---------------- */

export function NMark({ size = 72, animated = false }: { size?: number; animated?: boolean }) {
  const draw = (delay: number) => ({
    initial: animated ? { pathLength: 0, opacity: 0 } : false,
    animate: animated ? { pathLength: 1, opacity: 1 } : undefined,
    transition: { duration: 0.95, delay, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  })

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="NIORYX bow and arrow emblem">
      <defs>
        <linearGradient id="nx-mark-gold" x1="10" y1="5" x2="110" y2="115">
          <stop offset="0%" stopColor="#fff1c3" />
          <stop offset="48%" stopColor="#d6b36a" />
          <stop offset="100%" stopColor="#8e682f" />
        </linearGradient>
      </defs>
      <motion.path {...draw(0)} d="M29 10 C7 30 7 90 29 110" stroke="url(#nx-mark-gold)" strokeWidth="4.5" strokeLinecap="round" />
      <motion.path {...draw(0.15)} d="M29 10 L95 110" stroke="url(#nx-mark-gold)" strokeWidth="4.5" strokeLinecap="round" />
      <motion.path {...draw(0.45)} d="M108 60 H16" stroke="#e5c477" strokeWidth="2" strokeLinecap="round" />
      <motion.path {...draw(0.58)} d="M28 49 L16 60 L28 71" stroke="#f1d18a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
