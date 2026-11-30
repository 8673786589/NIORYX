/*
 * The intro's music: an ORIGINAL piece, generated live with the Web Audio
 * API (no audio file, nothing copyrighted). Space-ambient style: a pipe
 * organ that swells, a repeating arpeggio and a soft clock tick.
 *
 * It follows the intro's chapters (seconds from the intro's start):
 *   0.0  clock tick + low drone          (storm)
 *   1.9  arpeggio enters                  (noise)
 *   3.0  organ swell, quiet               (signal)
 *   4.4  organ fuller                     (pattern)
 *   5.8  full organ chord, then a calm 24s loop: Am → F → C → G
 *
 * Jargon: an "oscillator" makes a pure tone; adding several at whole-number
 * multiples of a note (harmonics) gives an organ-like sound. A "convolver"
 * adds reverb (the echo of a big hall).
 */

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12)

// Chord voicings as MIDI note numbers (A2 = 45).
const CHORDS = {
  Am: [45, 52, 57, 60, 64],
  F: [41, 48, 53, 57, 60],
  C: [48, 55, 60, 64, 67],
  G: [43, 50, 55, 59, 62],
}
const LOOP: Array<keyof typeof CHORDS> = ['Am', 'F', 'C', 'G']
const ARRIVE = 5.8
const CHORD_LEN = 6 // seconds per chord in the loop
const BEAT = 0.75 // clock tick (80 bpm)
const ARP_STEP = BEAT / 2
const ARP_SHAPE = [0, 1, 2, 3, 2, 1]

function chordAt(t: number) {
  if (t < ARRIVE) return CHORDS.Am
  return CHORDS[LOOP[Math.floor((t - ARRIVE) / CHORD_LEN) % LOOP.length]]
}

function makeReverb(ctx: AudioContext, seconds = 3.5) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const ir = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6
  }
  const node = ctx.createConvolver()
  node.buffer = ir
  return node
}

export type IntroScore = { start: (elapsed: number) => Promise<void>; stop: () => void }

export function createIntroScore(): IntroScore {
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let timer = 0
  let stopped = false

  const start = async (elapsed: number) => {
    if (ctx) stop() // never play two copies at once
    stopped = false
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const audio = new AC()
    ctx = audio
    await audio.resume()
    if (stopped || ctx !== audio) return // stopped while starting

    // Signal chain: voices → (dry + reverb) → compressor → master → speakers.
    const master = audio.createGain()
    masterGain = master
    master.gain.setValueAtTime(0, audio.currentTime)
    // Measured peak at 0.55 was ~0.24 (of 1.0), so 0.95 stays well clear of distortion.
    master.gain.linearRampToValueAtTime(0.95, audio.currentTime + 0.8)
    const comp = audio.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 3
    const bus = audio.createGain()
    const reverb = makeReverb(audio)
    const wet = audio.createGain()
    wet.gain.value = 0.55
    bus.connect(comp)
    bus.connect(reverb)
    reverb.connect(wet)
    wet.connect(comp)
    comp.connect(master)
    master.connect(audio.destination)

    // Score time t (seconds since the intro began) ↔ audio clock.
    const base = audio.currentTime - elapsed
    const at = (t: number) => base + t

    // Organ: several harmonics per note, slow swell in and out.
    const organ = (t: number, dur: number, notes: number[], level: number, bright: boolean) => {
      const t0 = Math.max(at(t), audio.currentTime)
      const harmonics = bright ? [[1, 1], [2, 0.55], [3, 0.22], [4, 0.2], [8, 0.07]] : [[1, 1], [2, 0.4], [4, 0.1]]
      const env = audio.createGain()
      const lp = audio.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = bright ? 3200 : 1400
      env.gain.setValueAtTime(0, t0)
      env.gain.linearRampToValueAtTime(level, t0 + Math.min(1.6, dur / 3))
      env.gain.setValueAtTime(level, t0 + dur - 1.4)
      env.gain.linearRampToValueAtTime(0, t0 + dur)
      env.connect(lp)
      lp.connect(bus)
      for (const n of notes) {
        for (const [h, g] of harmonics) {
          const osc = audio.createOscillator()
          const gain = audio.createGain()
          osc.frequency.value = midi(n) * h
          osc.detune.value = (Math.random() - 0.5) * 6 // tiny chorus
          gain.gain.value = (g / notes.length) * 0.5
          osc.connect(gain)
          gain.connect(env)
          osc.start(t0)
          osc.stop(t0 + dur + 0.1)
        }
      }
    }

    // Arpeggio note: plucked triangle wave.
    const pluck = (t: number, note: number, level: number) => {
      const t0 = at(t)
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = 'triangle'
      osc.frequency.value = midi(note)
      gain.gain.setValueAtTime(0, t0)
      gain.gain.linearRampToValueAtTime(level, t0 + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9)
      osc.connect(gain)
      gain.connect(bus)
      osc.start(t0)
      osc.stop(t0 + 1)
    }

    // Clock tick: a very short filtered noise burst.
    const noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.03), audio.sampleRate)
    noise.getChannelData(0).forEach((_, i, d) => (d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)))
    const tick = (t: number, level: number) => {
      const src = audio.createBufferSource()
      const bp = audio.createBiquadFilter()
      const gain = audio.createGain()
      src.buffer = noise
      bp.type = 'bandpass'
      bp.frequency.value = 3400
      bp.Q.value = 4
      gain.gain.value = level
      src.connect(bp)
      bp.connect(gain)
      gain.connect(comp) // dry: a tick in a cathedral sounds muddy
      src.start(at(t))
    }

    // Low drone under everything (A1 + E2), fades in.
    for (const [n, g] of [[33, 0.1], [40, 0.06]]) {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.frequency.value = midi(n)
      gain.gain.setValueAtTime(0, audio.currentTime)
      gain.gain.linearRampToValueAtTime(g, audio.currentTime + 3)
      osc.connect(gain)
      gain.connect(bus)
      osc.start()
    }

    // Fixed events before the loop (skipped if sound starts later).
    const intro: Array<[number, number, number, boolean]> = [
      // [start, duration, level, bright]
      [3.0, 3.2, 0.16, false],
      [4.4, 2.0, 0.24, false],
    ]
    for (const [t, dur, level, bright] of intro) if (t + dur > elapsed) organ(t, dur, CHORDS.Am, level, bright)

    // Lookahead scheduler: every 50 ms, book the sounds due in the next 250 ms.
    let nextTick = Math.ceil(elapsed / BEAT) * BEAT
    let nextArp = Math.max(1.9, Math.ceil(elapsed / ARP_STEP) * ARP_STEP)
    let nextChord = elapsed < ARRIVE ? ARRIVE : ARRIVE + Math.floor((elapsed - ARRIVE) / CHORD_LEN) * CHORD_LEN
    let arpIndex = 0
    if (nextChord < elapsed) {
      // Joined mid-chord: play the rest of the current one.
      organ(elapsed, nextChord + CHORD_LEN + 0.6 - elapsed, chordAt(elapsed), 0.3, true)
      nextChord += CHORD_LEN
    }

    const schedule = () => {
      if (stopped) return
      const horizon = audio.currentTime - base + 0.25
      while (nextTick < horizon) {
        tick(nextTick, nextTick < ARRIVE ? 0.09 : 0.05)
        nextTick += BEAT
      }
      while (nextArp < horizon) {
        const chord = chordAt(nextArp)
        const tones = [chord[2], chord[3], chord[4], chord[2] + 12]
        const level = nextArp < 3 ? 0.05 : nextArp < ARRIVE ? 0.08 : 0.06
        pluck(nextArp, tones[ARP_SHAPE[arpIndex++ % ARP_SHAPE.length]] + 12, level)
        nextArp += ARP_STEP
      }
      while (nextChord < horizon) {
        const first = nextChord === ARRIVE
        organ(nextChord, CHORD_LEN + 0.6, chordAt(nextChord + 0.01), first ? 0.42 : 0.3, true)
        nextChord += CHORD_LEN
      }
    }
    schedule()
    timer = window.setInterval(schedule, 50)
  }

  const stop = () => {
    stopped = true
    window.clearInterval(timer)
    const audio = ctx
    const gain = masterGain
    ctx = null
    masterGain = null
    if (!audio) return
    // Fade out over 0.6s, then release the audio device.
    if (gain) {
      const now = audio.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(gain.gain.value, now)
      gain.gain.linearRampToValueAtTime(0, now + 0.6)
    }
    window.setTimeout(() => void audio.close().catch(() => {}), 700)
  }

  return { start, stop }
}
