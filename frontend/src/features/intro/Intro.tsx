import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NMark } from '../../components/brand/NMark'
import { cn, focusRing } from '../../ui'
import { SignalField } from './SignalField'

/*
 * NIORYX intro: "signal from noise". The story is told by the canvas
 * (see SignalField) with four short lines of copy, then the wordmark.
 * Skip any time (button, Esc or Enter). Sound is off unless turned on.
 */

const lines = [
  { at: 0.3, text: 'Every day, millions of payments move.' },
  { at: 1.4, text: 'Almost all of it is noise.' },
  { at: 2.3, text: 'Some of it isn’t.' },
  { at: 3.1, text: 'NIORYX finds the pattern.' },
]
const ARRIVE_AT = 4.3

export function Intro({ onEnter, liveCount }: { onEnter: () => void; liveCount: number | null }) {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(() => (reduce ? lines.length + 1 : 0))
  const [soundOn, setSoundOn] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const enterRef = useRef<HTMLButtonElement>(null)
  const arrived = step > lines.length

  // Timeline: reveal one line at a time, then the wordmark.
  useEffect(() => {
    if (reduce) return
    const timers = [...lines.map((l) => l.at), ARRIVE_AT].map((at, i) =>
      window.setTimeout(() => setStep(i + 1), at * 1000)
    )
    return () => timers.forEach(clearTimeout)
  }, [reduce])

  useEffect(() => {
    if (arrived) enterRef.current?.focus()
  }, [arrived])

  const enter = () => {
    audioRef.current?.pause()
    onEnter()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault()
        audioRef.current?.pause()
        onEnter()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onEnter])

  const toggleSound = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      setSoundOn(false)
      return
    }
    try {
      audio.volume = 0.6
      await audio.play()
      setSoundOn(true)
    } catch {
      setSoundOn(false)
    }
  }

  const current = lines[Math.min(step, lines.length) - 1]

  return (
    <motion.main
      className="nx-ds fixed inset-0 z-50 overflow-hidden bg-ink font-sans text-fg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02, transition: { duration: 0.6, ease: [0.7, 0, 0.2, 1] } }}
      aria-label="NIORYX introduction"
    >
      <audio ref={audioRef} src="/audio/nioryx-intro.wav" preload="none" loop />
      <SignalField />
      {/* Soft vignette keeps the copy readable over the field. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_55%,rgb(7_9_12/0.92),rgb(7_9_12/0.35)_55%,transparent_80%)]" />

      <header className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <NMark size={30} />
          <span className="font-mono text-xs tracking-[0.25em] text-fg-3">AVYRNEX LABS · PROJECT 001</span>
        </div>
        {!arrived && (
          <button
            type="button"
            onClick={enter}
            className={cn('cursor-pointer rounded-md border border-line-strong bg-ink/60 px-4 py-2 text-sm text-fg-2 hover:text-fg', focusRing)}
          >
            Skip intro
          </button>
        )}
      </header>

      <section className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 sm:px-12 lg:px-20">
        <div className="max-w-xl" aria-live="polite">
          <AnimatePresence mode="wait">
            {!arrived && current && (
              <motion.p
                key={current.text}
                initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6 } }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.3 } }}
                className={cn(
                  'm-0 font-display text-2xl font-medium sm:text-4xl',
                  step === lines.length ? 'text-gold' : 'text-fg'
                )}
              >
                {current.text}
              </motion.p>
            )}

            {arrived && (
              <motion.div
                key="arrival"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }}
                className="flex flex-col gap-6"
              >
                <div>
                  <h1 className="m-0 font-display text-5xl font-semibold tracking-[0.12em] sm:text-7xl">
                    NIORYX<span className="text-gold">.</span>
                  </h1>
                  <p className="m-0 mt-3 text-lg text-fg-2">
                    Explainable fraud intelligence. See the pattern, and the reason behind it.
                  </p>
                </div>

                <p className="m-0 inline-flex w-fit items-center gap-2 rounded-sm border border-line px-3 py-1.5 font-mono text-xs tracking-wide text-signal uppercase">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-glow-signal" />
                  {liveCount === null ? 'Connecting to live data…' : `Watching ${liveCount.toLocaleString('en-IN')} live transactions`}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    ref={enterRef}
                    type="button"
                    onClick={enter}
                    className={cn(
                      'group inline-flex h-12 cursor-pointer items-center gap-3 rounded-md border-0 bg-gold px-6 font-sans text-base font-semibold text-on-accent',
                      'transition-colors duration-(--duration-fast) hover:bg-gold-strong',
                      focusRing
                    )}
                  >
                    Enter workspace
                    <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-(--duration-base) group-hover:translate-x-1" />
                  </button>
                  <span className="font-mono text-xs text-fg-3">or press Enter</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <footer className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-5 font-mono text-xs text-fg-3 sm:p-8">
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
