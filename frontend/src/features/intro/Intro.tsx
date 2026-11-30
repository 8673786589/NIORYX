import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NMark } from '../../components/brand/NMark'
import { useCountUp } from '../../hooks/useCountUp'
import type { PaySimView } from '../data/paysimSummary'
import { cn, focusRing } from '../../ui'
import { DataStorm, PATTERN_END, SCAN_END, SETTLE_END, STORM_END } from './DataStorm'
import { createIntroScore, type IntroScore } from './introScore'

/*
 * NIORYX intro: "data storm → reveal". The canvas (DataStorm) fills the
 * whole screen; four short chapters of copy are timed to its phases, then
 * the wordmark lands in the centre. Every number is real: totals from the
 * full PaySim file. Skip any time (button, Esc or Enter). Sound is opt-in.
 */

const ARRIVE_AT = PATTERN_END + 0.2
const STEPS = [0.25, STORM_END + 0.1, SETTLE_END, SCAN_END, ARRIVE_AT]
const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')
const ease = [0.16, 1, 0.3, 1] as const

function Chapter({ index, label, children }: { index: number; label: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease } }}
      exit={{ opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.3 } }}
      className="flex flex-col items-center gap-4"
    >
      <span className="font-mono text-xs tracking-[0.3em] text-fg-3 uppercase">
        {String(index).padStart(2, '0')} · {label}
      </span>
      <div className="font-display text-3xl font-medium text-balance sm:text-5xl">{children}</div>
    </motion.div>
  )
}

export function Intro({ onEnter, stats }: { onEnter: () => void; stats: PaySimView | null }) {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(() => (reduce ? STEPS.length : 0))
  const [soundOn, setSoundOn] = useState(false)
  // Original generated score (see introScore.ts). Browsers only allow
  // sound after a click, so it starts from the Sound button, in sync
  // with how far the intro has already played.
  const scoreRef = useRef<IntroScore | null>(null)
  const startedAt = useRef(0)
  const enterRef = useRef<HTMLButtonElement>(null)
  const arrived = step >= STEPS.length
  const rows = useCountUp(stats?.rows ?? 0, 1500)

  // Timeline: one chapter per canvas phase, then the wordmark.
  useEffect(() => {
    if (reduce) return
    const timers = STEPS.map((at, i) => window.setTimeout(() => setStep(i + 1), at * 1000))
    return () => timers.forEach(clearTimeout)
  }, [reduce])

  useEffect(() => {
    if (arrived) enterRef.current?.focus()
  }, [arrived])

  // Intro clock for the music; the music always stops when the intro closes.
  useEffect(() => {
    startedAt.current = performance.now()
    return () => scoreRef.current?.stop()
  }, [])

  const enter = () => {
    scoreRef.current?.stop()
    onEnter()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault()
        scoreRef.current?.stop()
        onEnter()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onEnter])

  const toggleSound = async () => {
    if (soundOn) {
      scoreRef.current?.stop()
      setSoundOn(false)
      return
    }
    try {
      scoreRef.current ??= createIntroScore()
      // Reduced motion shows the final frame at once, so the music joins there too.
      const elapsed = reduce ? ARRIVE_AT : (performance.now() - startedAt.current) / 1000
      await scoreRef.current.start(elapsed)
      setSoundOn(true)
    } catch {
      setSoundOn(false)
    }
  }

  const drainedShare = stats && stats.emptied_accounts ? Math.round((stats.emptied_accounts_fraud / stats.emptied_accounts) * 100) : 0

  return (
    <motion.main
      className="nx-ds fixed inset-0 z-50 overflow-hidden bg-ink font-sans text-fg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: 'blur(6px)', transition: { duration: 0.7, ease: [0.7, 0, 0.2, 1] } }}
      aria-label="NIORYX introduction"
    >
      <DataStorm />
      {/* Centre vignette keeps the copy readable over the full-screen field. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_42%_38%_at_50%_50%,rgb(7_9_12/0.94),rgb(7_9_12/0.6)_55%,transparent_100%)]" />

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <NMark size={30} />
          <span className="font-mono text-xs tracking-[0.25em] text-fg-3 max-sm:hidden">AVYRNEX LABS · PROJECT 001</span>
        </div>
        {!arrived && (
          <button
            type="button"
            onClick={enter}
            className={cn('cursor-pointer rounded-md border border-line-strong bg-ink/70 px-4 py-2 text-sm text-fg-2 backdrop-blur hover:text-fg', focusRing)}
          >
            Skip intro
          </button>
        )}
      </header>

      <section className="absolute inset-0 flex items-center justify-center px-6 text-center">
        <div className="w-full max-w-3xl" aria-live="polite">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <Chapter key="c1" index={1} label="Volume">
                {stats ? (
                  <>
                    <span className="block font-mono text-5xl font-semibold tracking-tight text-fg tabular-nums sm:text-7xl">{fmt(rows)}</span>
                    <span className="mt-3 block text-xl text-fg-2 sm:text-2xl">payments in {Math.ceil(stats.steps / 24)} days.</span>
                  </>
                ) : (
                  'Millions of payments move every day.'
                )}
              </Chapter>
            )}
            {step === 2 && (
              <Chapter key="c2" index={2} label="Noise">
                Almost all of them are <span className="text-fg-2">honest.</span>
              </Chapter>
            )}
            {step === 3 && (
              <Chapter key="c3" index={3} label="Signal">
                {stats ? (
                  <>
                    <span className="text-risk-critical">{fmt(stats.fraud)}</span> are not.
                    <span className="mt-3 block text-lg text-fg-3 sm:text-xl">The old rule caught {fmt(stats.flagged)}.</span>
                  </>
                ) : (
                  <>Some of them <span className="text-risk-critical">are not.</span></>
                )}
              </Chapter>
            )}
            {step === 4 && (
              <Chapter key="c4" index={4} label="Pattern">
                NIORYX finds the pattern <span className="text-gold">and explains why.</span>
              </Chapter>
            )}

            {arrived && (
              <motion.div
                key="arrival"
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.08 } } }}
                className="flex flex-col items-center gap-5 sm:gap-7"
              >
                <motion.p
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}
                  className="m-0 font-mono text-xs tracking-[0.35em] text-signal uppercase"
                >
                  Explainable fraud intelligence
                </motion.p>

                <h1 className="m-0 flex font-display text-5xl font-semibold tracking-[0.12em] sm:text-8xl sm:tracking-[0.14em]" aria-label="NIORYX">
                  {'NIORYX'.split('').map((ch, i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      variants={{
                        hidden: { opacity: 0, y: 24, filter: 'blur(10px)' },
                        show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease } },
                      }}
                    >
                      {ch}
                    </motion.span>
                  ))}
                  <motion.span
                    aria-hidden="true"
                    className="text-gold"
                    variants={{ hidden: { opacity: 0, scale: 0 }, show: { opacity: 1, scale: 1, transition: { delay: 0.5, type: 'spring', stiffness: 400, damping: 18 } } }}
                  >
                    .
                  </motion.span>
                </h1>

                <motion.p
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}
                  className="m-0 max-w-xl text-lg text-balance text-fg-2"
                >
                  See the pattern hidden in millions of payments, and the reason behind every alert.
                </motion.p>

                {stats && (
                  <motion.dl
                    variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}
                    className="m-0 grid w-full max-w-2xl grid-cols-1 divide-line overflow-hidden rounded-lg border border-line bg-ink/70 backdrop-blur sm:grid-cols-3 sm:divide-x max-sm:divide-y"
                  >
                    {[
                      { value: fmt(stats.rows), label: 'transactions analysed', tone: 'text-fg' },
                      { value: fmt(stats.fraud), label: 'labelled fraud', tone: 'text-risk-critical' },
                      { value: `${drainedShare}%`, label: `of ${fmt(stats.emptied_accounts)} balance-draining transfers were fraud`, tone: 'text-gold' },
                    ].map((s) => (
                      <div key={s.label} className="flex flex-col gap-1 px-5 py-3 sm:py-4">
                        <dd className={cn('m-0 font-mono text-2xl font-medium tabular-nums', s.tone)}>{s.value}</dd>
                        <dt className="text-xs text-fg-3">{s.label}</dt>
                      </div>
                    ))}
                  </motion.dl>
                )}

                <motion.div
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <button
                    ref={enterRef}
                    type="button"
                    onClick={enter}
                    className={cn(
                      'group relative inline-flex h-13 cursor-pointer items-center gap-3 overflow-hidden rounded-md border-0 bg-gold px-7 font-sans text-base font-semibold text-on-accent',
                      'shadow-glow-gold transition-colors duration-(--duration-fast) hover:bg-gold-strong',
                      focusRing
                    )}
                  >
                    {/* A light sweep across the button, every few seconds. */}
                    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 animate-sheen bg-fg/30 motion-reduce:hidden" />
                    Enter workspace
                    <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-(--duration-base) group-hover:translate-x-1" />
                  </button>
                  <span className="font-mono text-xs text-fg-3 max-sm:hidden">or press Enter</span>
                </motion.div>

                {stats && (
                  <motion.p
                    variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.8 } } }}
                    className="m-0 font-mono text-[11px] text-fg-3"
                  >
                    Figures: PaySim research dataset (synthetic), all {fmt(stats.rows)} rows
                  </motion.p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Timeline progress, a thin gold line along the bottom. */}
      {!arrived && (
        <motion.div
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-gold/70"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1, transition: { duration: ARRIVE_AT, ease: 'linear' } }}
        />
      )}

      <footer className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 p-5 font-mono text-xs text-fg-3 sm:p-8">
        <button
          type="button"
          onClick={() => void toggleSound()}
          aria-pressed={soundOn}
          className={cn('inline-flex cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent p-1 text-fg-3 hover:text-fg', focusRing)}
        >
          {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          {soundOn ? 'Sound on' : 'Sound off'}
        </button>
        <span>Created by Vinay Konda Reddy Goluguri</span>
      </footer>
    </motion.main>
  )
}
