import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NMark } from '../../components/brand/NMark'
import { ObserverFigure } from './ObserverFigure'

/* ---------------- CINEMATIC INTRO — NIORYX SYSTEM AWAKENING ---------------- */
export function Intro({ onEnter }: { onEnter: () => void }) {
  const reducedMotion = useReducedMotion()
  const [phase, setPhase] = useState(() => (reducedMotion ? 5 : 0))
  const [about, setAbout] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const stopAmbient = () => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
    setSoundOn(false)
  }

  const startAmbient = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (!audio.paused) {
      stopAmbient()
      return
    }

    try {
      audio.volume = 0
      await audio.play()
      setSoundOn(true)

      const started = performance.now()

      const fade = (now: number) => {
        if (!audioRef.current || audio.paused) return

        const p = Math.min(1, (now - started) / 1400)
        audio.volume = 0.72 * p

        if (p < 1) requestAnimationFrame(fade)
      }

      requestAnimationFrame(fade)
    } catch (error) {
      console.error('NIORYX intro soundtrack could not start:', error)
      setSoundOn(false)
    }
  }

  useEffect(() => {
    if (reducedMotion) return

    const timers = [
      window.setTimeout(() => setPhase(1), 350),
      window.setTimeout(() => setPhase(2), 1100),
      window.setTimeout(() => setPhase(3), 2050),
      window.setTimeout(() => setPhase(4), 2950),
      window.setTimeout(() => setPhase(5), 3900),
    ]

    return () => timers.forEach(clearTimeout)
  }, [reducedMotion])

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && about) {
        setAbout(false)
      } else if (event.key === 'Enter' && phase >= 5 && !about) {
        stopAmbient()
        onEnter()
      }
    }

    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [phase, about, onEnter])

  return (
    <motion.main
      className="intro-screen observer-intro nx-awakening"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.025, filter: 'blur(16px)' }}
      transition={{ duration: 1.05, ease: [0.7, 0, 0.2, 1] }}
    >
      <audio ref={audioRef} src="/audio/nioryx-intro.wav" preload="auto" />
      <div className="nx-awakening-grid" />
      <div className="nx-awakening-vignette" />
      <div className="nx-awakening-beam" />
      <div className="nx-awakening-orbit nx-orbit-a" />
      <div className="nx-awakening-orbit nx-orbit-b" />
      <div className="nx-awakening-orbit nx-orbit-c" />

      <header className="nx-awakening-header">
        <div className="nx-header-brand">
          <NMark size={42} animated />
          <span>AVYRNEX LABS <b>Ⅰ</b> PROJECT 001</span>
        </div>
        <div className="nx-header-state">
          <i /> SYSTEM ONLINE <span>·</span> EXPLAINABLE FRAUD INTELLIGENCE
        </div>
      </header>

      <section className="nx-awakening-stage" aria-label="NIORYX system introduction">
        <div className="nx-stage-copy">
          <motion.div
            className="nx-pretitle"
            initial={{ opacity: 0, x: -30 }}
            animate={{
              opacity: phase >= 1 ? 1 : 0,
              x: phase >= 1 ? 0 : -30,
            }}
            transition={{ duration: 0.8 }}
          >
            <span className="nx-pretitle-index">01 / PERCEPTION</span>
            <i /> AN INTELLIGENCE BEYOND THE OBVIOUS
          </motion.div>

          <motion.div
            className="nx-title-lockup"
            initial={{ opacity: 0, y: 38, filter: 'blur(18px)' }}
            animate={{
              opacity: phase >= 2 ? 1 : 0,
              y: phase >= 2 ? 0 : 38,
              filter: phase >= 2 ? 'blur(0px)' : 'blur(18px)',
            }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="nx-title-overline">
              AUTONOMOUS SIGNAL ANALYSIS <span>Ⅰ NX-001</span>
            </div>
            <h1>
              NIORYX<span className="nx-title-period">.</span>
            </h1>
            <div className="nx-title-underline"><i /></div>
          </motion.div>

          <motion.p
            className="nx-awakening-description"
            initial={{ opacity: 0, y: 18 }}
            animate={{
              opacity: phase >= 3 ? 1 : 0,
              y: phase >= 3 ? 0 : 18,
            }}
            transition={{ duration: 0.8 }}
          >
            Beyond detecting suspicious activity.<br />
            Understand the signals. Reveal the connections.<br />
            <strong>Make every decision explainable.</strong>
          </motion.p>

          <motion.div
            className="nx-system-readout"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 4 ? 1 : 0 }}
            transition={{ duration: 0.7 }}
          >
            <div><span>CORE</span><b>EXPLAINABLE INTELLIGENCE</b></div>
            <div><span>MODE</span><b>HUMAN-LED / AI-POWERED</b></div>
            <div>
              <span>STATUS</span>
              <b className="nx-live-text">READY FOR INPUT</b>
            </div>
          </motion.div>

          <AnimatePresence>
            {phase >= 5 && (
              <motion.div
                className="nx-awakening-actions"
                initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.8 }}
              >
                <motion.button
                  className="nx-enter-button"
                  whileHover={{ scale: 1.025, x: 5 }}
                  whileTap={{ scale: 0.975 }}
                  onClick={() => {
                    stopAmbient()
                    onEnter()
                  }}
                >
                  <span>INITIALIZE WORKSPACE</span>
                  <b>↗</b>
                </motion.button>

                <button
                  className="nx-vision-button"
                  onClick={() => setAbout(true)}
                >
                  EXPLORE THE VISION <span>＋</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.div
          className="nx-observer-chamber"
          initial={{ opacity: 0, scale: 0.88, x: 80 }}
          animate={{
            opacity: phase >= 1 ? 1 : 0,
            scale: phase >= 1 ? 1 : 0.88,
            x: phase >= 1 ? 0 : 80,
          }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="nx-chamber-label nx-chamber-label-top">
            <span>ENTITY 001</span><b>THE OBSERVER</b>
          </div>

          <div className="nx-chamber-core">
            <div className="nx-core-crosshair" />
            <Canvas
              camera={{ position: [0, 0.25, 4.65], fov: 38 }}
              dpr={[1, 1.5]}
              gl={{ alpha: true, antialias: true }}
            >
              <ObserverFigure />
            </Canvas>
          </div>

          <div className="nx-chamber-axis nx-axis-x" />
          <div className="nx-chamber-axis nx-axis-y" />

          <div className="nx-chamber-label nx-chamber-label-bottom">
            <span>NEURAL PERCEPTION FIELD</span>
            <b><i /> TRACKING ACTIVE</b>
          </div>

          <div className="nx-chamber-coordinates">
            X 00.721 <span>Ⅰ</span> Y 04.118 <span>Ⅰ</span> Z 01.001
          </div>
        </motion.div>
      </section>

      <footer className="nx-awakening-footer">
        <span>NIORYX <b>Ⅰ</b> 001 <b>Ⅰ</b> SYSTEM AWAKENING</span>
        <span>CREATED BY VINAY KONDA REDDY GOLUGURI</span>
        <button
          className={`nx-audio-control ${soundOn ? 'is-playing' : ''}`}
          onClick={() => void startAmbient()}
          aria-pressed={soundOn}
        >
          <i>{soundOn ? 'Ⅱ' : '▶'}</i>
          {soundOn ? 'AUDIO TRANSMITTING' : 'ACTIVATE AUDIO'}
        </button>
      </footer>

      <AnimatePresence>
        {about && (
          <motion.div
            className="modal-backdrop nx-vision-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAbout(false)}
          >
            <motion.div
              className="modal-card nx-vision-card"
              initial={{
                opacity: 0,
                scale: 0.94,
                y: 28,
                filter: 'blur(12px)',
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                filter: 'blur(0px)',
              }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              onClick={event => event.stopPropagation()}
            >
              <button
                className="modal-close"
                onClick={() => setAbout(false)}
              >
                <X />
              </button>
              <span className="eyebrow">THE NIORYX VISION / 001</span>
              <h2>See beyond the transaction.</h2>
              <p>
                NIORYX brings signals, entities and risk context into one
                explainable intelligence environment. It is designed to help
                people understand not only what happened, but why it matters.
              </p>
              <p className="gold-copy">
                Human judgement. Machine intelligence. Explainable outcomes.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  )
}
