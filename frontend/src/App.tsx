import GoogleSignIn from './GoogleSignIn'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line, OrbitControls, Stars, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BrainCircuit,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Database,
  Download,
  Eye,
  FileSearch,
  Fingerprint,
  Globe2,
  LayoutDashboard,
  LockKeyhole,
  MapPin,
  Menu,
  Network,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
  Zap,
  FileText,
  MoreHorizontal,
  ArrowRight,
  CheckCircle2
} from 'lucide-react'
import DatasetIntelligence from './components/DatasetIntelligence'
import './App.css'

type Risk = 'Low' | 'Medium' | 'High' | 'Critical'


type Transaction = {
  id: string
  merchant: string
  category: string
  amount: number
  location: string
  time: string
  risk: Risk
  score: number
}


const navItems = [
  { name: 'Overview', icon: LayoutDashboard, group: 'WORKSPACE' },
  { name: 'Transactions', icon: Wallet, group: 'WORKSPACE', count: '12' },
  { name: 'Fraud intelligence', icon: Fingerprint, group: 'WORKSPACE' },
  { name: 'Risk monitoring', icon: ShieldAlert, group: 'WORKSPACE', count: '17' },
  { name: 'Global activity', icon: Globe2, group: 'INTELLIGENCE' },
  { name: 'Entity network', icon: Network, group: 'INTELLIGENCE' },
  { name: 'AI intelligence', icon: BrainCircuit, group: 'INTELLIGENCE' },
  { name: 'Dataset Intelligence', icon: Database, group: 'INTELLIGENCE' },
  { name: 'Investigations', icon: FileSearch, group: 'OPERATIONS', count: '4' },
  { name: 'Evidence centre', icon: Database, group: 'OPERATIONS' },
  { name: 'Reports', icon: FileText, group: 'OPERATIONS' },
]

const money = (n: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(n)

const pageVariants: Variants = {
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

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
}

/* ---------------- EMBLEM ---------------- */

function NMark({ size = 72, animated = false }: { size?: number; animated?: boolean }) {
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

/* ---------------- GOLD CURSOR ---------------- */


function GoldenCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return

      setPos({ x: event.clientX, y: event.clientY })
      setVisible(true)
    }

    const handlePointerLeave = () => setVisible(false)

    window.addEventListener('pointermove', handlePointerMove)
    document.addEventListener('mouseleave', handlePointerLeave)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('mouseleave', handlePointerLeave)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        width: 22,
        height: 22,
        border: '1px solid rgba(214, 179, 106, 0.85)',
        borderRadius: '50%',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
        zIndex: 9999,
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.15s ease',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 4,
          height: 4,
          borderRadius: '50%',
          background: '#d6b36a',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      />
    </div>
  )
}

/* ---------------- NIORYX: 3D INTELLIGENCE UNIVERSE ---------------- */

function ObserverFigure() {
  const universeRef = useRef<THREE.Group>(null)
  const networkRef = useRef<THREE.Group>(null)
  const signalRef = useRef<THREE.Points>(null)
  const coinRefs = useRef<(THREE.Group | null)[]>([])
  const shieldRefs = useRef<(THREE.Group | null)[]>([])

  const scene = useMemo(() => {
    // 3D N emblem geometry
    const nShape = new THREE.Shape()
    nShape.moveTo(-0.48, -0.65)
    nShape.lineTo(-0.48, 0.65)
    nShape.lineTo(-0.22, 0.65)
    nShape.lineTo(0.40, -0.20)
    nShape.lineTo(0.40, 0.65)
    nShape.lineTo(0.68, 0.65)
    nShape.lineTo(0.68, -0.65)
    nShape.lineTo(0.40, -0.65)
    nShape.lineTo(-0.20, 0.18)
    nShape.lineTo(-0.20, -0.65)
    nShape.closePath()

    const nGeometry = new THREE.ExtrudeGeometry(nShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
    })
    nGeometry.center()

    // Neural network sphere
    const nodes: THREE.Vector3[] = []
    const nodeCount = 190
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))

    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2
      const radius = Math.sqrt(1 - y * y)
      const angle = goldenAngle * i

      nodes.push(
        new THREE.Vector3(
          Math.cos(angle) * radius * 0.92,
          y * 0.92,
          Math.sin(angle) * radius * 0.92
        )
      )
    }

    const nodePositions: number[] = []
    nodes.forEach(p => nodePositions.push(p.x, p.y, p.z))

    const linePositions: number[] = []

    nodes.forEach((point, index) => {
      const nearby = nodes
        .map((other, otherIndex) => ({
          index: otherIndex,
          distance: point.distanceTo(other),
        }))
        .filter(item => item.index > index && item.distance < 0.34)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4)

      nearby.forEach(item => {
        const other = nodes[item.index]
        linePositions.push(
          point.x, point.y, point.z,
          other.x, other.y, other.z
        )
      })
    })

    const signalPairs: [THREE.Vector3, THREE.Vector3][] = []

    for (let i = 0; i < nodes.length; i += 5) {
      const nearest = nodes
        .map((point, index) => ({
          point,
          index,
          distance: nodes[i].distanceTo(point),
        }))
        .filter(item => item.index !== i)
        .sort((a, b) => a.distance - b.distance)[0]

      if (nearest) signalPairs.push([nodes[i], nearest.point])
    }

    const signalGeometry = new THREE.BufferGeometry()
    signalGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array(signalPairs.length * 3),
        3
      )
    )

    // Text rendered as a texture for the 3D identity panel
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 300
    const ctx = canvas.getContext('2d')

    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      ctx.font = 'bold 62px Arial'
      ctx.fillStyle = '#9befff'
      ctx.shadowColor = '#38cfff'
      ctx.shadowBlur = 22
      ctx.fillText('PROJECT 1', 512, 78)

      ctx.font = 'bold 112px Arial'
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = '#806dff'
      ctx.shadowBlur = 28
      ctx.fillText('NIORYX', 512, 205)
    }

    const titleTexture = new THREE.CanvasTexture(canvas)
    titleTexture.colorSpace = THREE.SRGBColorSpace

    // Cybersecurity shield geometry
    const shieldShape = new THREE.Shape()
    shieldShape.moveTo(0, 0.45)
    shieldShape.lineTo(0.34, 0.28)
    shieldShape.lineTo(0.29, -0.12)
    shieldShape.lineTo(0, -0.48)
    shieldShape.lineTo(-0.29, -0.12)
    shieldShape.lineTo(-0.34, 0.28)
    shieldShape.closePath()

    const shieldGeometry = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    })
    shieldGeometry.center()

    const coinGeometry = new THREE.CylinderGeometry(0.20, 0.20, 0.055, 48)

    const ringGeometry = new THREE.TorusGeometry(1.22, 0.009, 8, 160)
    const outerRingGeometry = new THREE.TorusGeometry(1.48, 0.006, 8, 180)

    return {
      nGeometry,
      nodes,
      nodeGeometry: new THREE.BufferGeometry().setFromPoints(nodes),
      lineGeometry: new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(linePositions, 3)
      ),
      signalGeometry,
      signalPairs,
      titleTexture,
      shieldGeometry,
      coinGeometry,
      ringGeometry,
      outerRingGeometry,
    }
  }, [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime

    if (universeRef.current) {
      universeRef.current.rotation.y += delta * 0.075
    }

    if (networkRef.current) {
      networkRef.current.rotation.y += delta * 0.12
      networkRef.current.rotation.x = Math.sin(t * 0.25) * 0.08
    }

    // Moving electrical signals
    if (signalRef.current) {
      const attribute = signalRef.current.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute

      const array = attribute.array as Float32Array

      scene.signalPairs.forEach((pair, index) => {
        const progress = (t * 0.42 + index * 0.137) % 1
        const point = pair[0].clone().lerp(pair[1], progress)

        array[index * 3] = point.x
        array[index * 3 + 1] = point.y
        array[index * 3 + 2] = point.z
      })

      attribute.needsUpdate = true
    }

    // Floating cryptocurrency coins
    coinRefs.current.forEach((coin, index) => {
      if (!coin) return

      coin.rotation.y += delta * (0.8 + index * 0.15)
      coin.rotation.x = Math.sin(t * 0.8 + index) * 0.15
      coin.position.y =
        Math.sin(t * 0.9 + index * 2) * 0.07
    })

    // Floating cyber shields
    shieldRefs.current.forEach((shield, index) => {
      if (!shield) return

      shield.rotation.y = Math.sin(t * 0.45 + index) * 0.25
      shield.position.y =
        Math.sin(t * 0.7 + index * 2) * 0.06
    })
  })

  const coinPositions: [number, number, number][] = [
    [-1.38, 0.52, 0.05],
    [1.38, 0.48, 0.05],
    [-1.30, -0.58, 0.05],
    [1.30, -0.58, 0.05],
  ]

  const shieldPositions: [number, number, number][] = [
    [-1.65, 0.02, 0.02],
    [1.65, 0.02, 0.02],
  ]

  return (
    <group ref={universeRef} position={[0, 0, 0]} scale={0.91}>
      <ambientLight intensity={0.8} />

      <pointLight
        position={[0, 2, 3]}
        color="#53dfff"
        intensity={2.8}
      />

      <pointLight
        position={[-2, -1, 2]}
        color="#456dff"
        intensity={2}
      />

      <pointLight
        position={[2, 1, -2]}
        color="#a06bff"
        intensity={2.2}
      />

      {/* THE 3D N EMBLEM — ABOVE THE ENTIRE SYSTEM */}
      <group position={[0, 1.48, 0.1]} scale={0.42}>
        <mesh geometry={scene.nGeometry}>
          <meshPhysicalMaterial
            color="#c4f7ff"
            emissive="#168dcb"
            emissiveIntensity={1.1}
            metalness={0.88}
            roughness={0.18}
            clearcoat={1}
          />
        </mesh>

        <pointLight
          position={[0, 0, 0.6]}
          color="#53eaff"
          intensity={1.6}
        />
      </group>

      {/* PROJECT 1 / NIORYX IDENTITY */}
      <mesh position={[0, 0.94, 0.55]}>
      <planeGeometry args={[1.85, 0.54]} />
        <meshBasicMaterial
          map={scene.titleTexture}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* CENTRAL NEURAL INTELLIGENCE NETWORK */}
      <group ref={networkRef} position={[0, -0.20, 0]} scale={0.76}>
        <mesh>
          <icosahedronGeometry args={[0.92, 3]} />
          <meshPhysicalMaterial
            color="#122c54"
            emissive="#102b65"
            emissiveIntensity={0.38}
            metalness={0.65}
            roughness={0.35}
            transparent
            opacity={0.16}
            wireframe
          />
        </mesh>

        <lineSegments geometry={scene.lineGeometry}>
          <lineBasicMaterial
            color="#43dfff"
            transparent
            opacity={0.48}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>

        <points geometry={scene.nodeGeometry}>
          <pointsMaterial
            color="#80edff"
            size={0.027}
            transparent
            opacity={0.96}
            sizeAttenuation
            blending={THREE.AdditiveBlending}
          />
        </points>

        <points
          ref={signalRef}
          geometry={scene.signalGeometry}
        >
          <pointsMaterial
            color="#e4a8ff"
            size={0.052}
            transparent
            opacity={1}
            sizeAttenuation
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      {/* ORBITING INTELLIGENCE RINGS */}
      <mesh
        geometry={scene.ringGeometry}
        rotation={[1.1, 0.2, 0.15]}
        position={[0, -0.12, 0]}
      >
        <meshBasicMaterial
          color="#55dfff"
          transparent
          opacity={0.62}
        />
      </mesh>

      <mesh
        geometry={scene.outerRingGeometry}
        rotation={[0.9, -0.3, 0.4]}
        position={[0, -0.12, 0]}
      >
        <meshBasicMaterial
          color="#9276ff"
          transparent
          opacity={0.48}
        />
      </mesh>

      {/* 3D CRYPTOCURRENCY / BLOCKCHAIN COINS */}
      {coinPositions.map((position, index) => (
        <group
          key={`coin-${index}`}
          ref={node => { coinRefs.current[index] = node }}
          position={position}
          scale={0.58}
        >
          <mesh geometry={scene.coinGeometry}>
            <meshPhysicalMaterial
              color={index % 2 === 0 ? '#e4bd68' : '#91bfff'}
              emissive={index % 2 === 0 ? '#6e4510' : '#153c86'}
              emissiveIntensity={0.65}
              metalness={0.95}
              roughness={0.2}
            />
          </mesh>

          <mesh position={[0, 0.034, 0]}>
            <torusGeometry args={[0.13, 0.009, 8, 32]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? '#fff0bd' : '#c5e9ff'}
            />
          </mesh>
        </group>
      ))}

      {/* CYBERSECURITY SHIELDS */}
      {shieldPositions.map((position, index) => (
        <group
          key={`shield-${index}`}
          ref={node => { shieldRefs.current[index] = node }}
          position={position}
        >
          <mesh geometry={scene.shieldGeometry}>
            <meshPhysicalMaterial
              color="#76e9ff"
              emissive="#0874b9"
              emissiveIntensity={0.9}
              metalness={0.75}
              roughness={0.22}
              transparent
              opacity={0.92}
            />
          </mesh>

          <mesh position={[0, 0, 0.08]}>
            <torusGeometry args={[0.105, 0.014, 8, 32]} />
            <meshBasicMaterial color="#e1fbff" />
          </mesh>
        </group>
      ))}

      {/* DATA PARTICLES */}
      {Array.from({ length: 32 }, (_, index) => {
        const angle = (index / 32) * Math.PI * 2
        const radius = 1.85 + (index % 3) * 0.08

        return (
          <mesh
            key={`data-${index}`}
            position={[
              Math.cos(angle) * radius,
              Math.sin(angle) * radius * 0.72,
              Math.sin(angle * 2) * 0.16,
            ]}
          >
            <sphereGeometry args={[0.018 + (index % 3) * 0.005, 8, 8]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? '#56eaff' : '#a68aff'}
            />
          </mesh>
        )
      })}
    </group>
  )
}


/* ---------------- CINEMATIC INTRO — NIORYX SYSTEM AWAKENING ---------------- */
function Intro({ onEnter }: { onEnter: () => void }) {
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

/* ---------------- 3D EARTH ---------------- */


function Earth() {
  function latLong(lat: number, lon: number, radius = 1.5) {
  const phi = (90 - lat) * Math.PI / 180
  const theta = (lon + 180) * Math.PI / 180

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}
  const group = useRef<THREE.Group>(null)

  const [earthTextureSource, normalTexture, nightTextureSource] = useTexture([
    'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',
    'https://threejs.org/examples/textures/planets/earth_normal_2048.jpg',
    'https://threejs.org/examples/textures/planets/earth_lights_2048.png',
  ])

  const earthTexture = useMemo(() => {
    const texture = earthTextureSource.clone()
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [earthTextureSource])

  const nightTexture = useMemo(() => {
    const texture = nightTextureSource.clone()
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [nightTextureSource])

  const routes = useMemo(() => {
    const cities = [
      latLong(17.385, 78.4867),
      latLong(51.5072, -0.1276),
      latLong(40.7128, -74.006),
      latLong(35.6762, 139.6503),
      latLong(25.2048, 55.2708),
      latLong(1.3521, 103.8198),
      latLong(50.1109, 8.6821),
      latLong(19.076, 72.8777),
    ]

    return [
      [0, 1], [0, 4], [1, 2], [2, 3],
      [3, 5], [4, 5], [5, 6], [6, 7],
      [1, 6], [2, 7],
    ].map(([a, b], index) => {
      const start = cities[a]
      const end = cities[b]
      const middle = start.clone().add(end).normalize()
        .multiplyScalar(1.9 + (index % 3) * 0.08)

      return new THREE.QuadraticBezierCurve3(start, middle, end).getPoints(48)
    })
  }, [])

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.045
      group.current.rotation.x =
        Math.sin(state.clock.elapsedTime * 0.12) * 0.035
    }
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1.5, 96, 96]} />
        <meshStandardMaterial
          map={earthTexture}
          normalMap={normalTexture}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      <mesh scale={1.003}>
        <sphereGeometry args={[1.5, 96, 96]} />
        <meshBasicMaterial
          map={nightTexture}
          color="#f5d995"
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[1.515, 64, 64]} />
        <meshBasicMaterial
          color="#b7f34a"
          wireframe
          transparent
          opacity={0.035}
        />
      </mesh>

      {routes.map((points, index) => (
        <Line
          key={index}
          points={points}
          color={index % 3 === 0 ? '#d6b36a' : '#b7f34a'}
          transparent
          opacity={0.7}
          lineWidth={1.2}
        />
      ))}

      {[
        latLong(17.385, 78.4867),
        latLong(51.5072, -0.1276),
        latLong(40.7128, -74.006),
        latLong(35.6762, 139.6503),
        latLong(25.2048, 55.2708),
        latLong(1.3521, 103.8198),
      ].map((point, index) => (
        <mesh key={index} position={point}>
          <sphereGeometry args={[0.027, 12, 12]} />
          <meshBasicMaterial
            color={index === 0 ? '#d6b36a' : '#b7f34a'}
          />
        </mesh>
      ))}

      <mesh>
        <sphereGeometry args={[1.56, 64, 64]} />
        <meshBasicMaterial
          color="#b7f34a"
          transparent
          opacity={0.045}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  )
}

function GlobeScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5.4], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[4, 3, 5]}
        intensity={2.2}
        color="#fff5d9"
      />
      <pointLight
        position={[-4, -2, -3]}
        intensity={1.1}
        color="#b7f34a"
      />

      <Suspense fallback={null}>
        <Stars
          radius={35}
          depth={25}
          count={1100}
          factor={1.7}
          fade
          speed={0.42}
        />
        <Earth />
      </Suspense>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={1.1}
        maxPolarAngle={2.05}
      />
    </Canvas>
  )
}


/* ---------------- SECTION HEADING ---------------- */

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: React.ReactNode
  description: string
  action?: React.ReactNode
}) {
  return (
    <motion.div
      className="section-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div>
        <div className="eyebrow">
          <i />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action && <div className="section-heading-action">{action}</div>}
    </motion.div>
  )
}

/* ---------------- METRIC CARD ---------------- */

function MetricCard({
  label,
  value,
  change,
  icon: Icon,
  accent = 'lime',
  index = 0,
}: {
  label: string
  value: string
  change: string
  icon: React.ElementType
  accent?: string
  index?: number
}) {
  return (
    <motion.div
      className={`metric-card metric-${accent}`}
      variants={pageVariants}
      whileHover={{ y: -5, borderColor: 'rgba(183,243,74,.32)' }}
      transition={{ duration: 0.25 }}
    >
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">
          <Icon size={19} strokeWidth={1.6} />
        </div>
      </div>

      <motion.strong
        className="metric-value"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 + index * 0.08, duration: 0.5 }}
      >
        {value}
      </motion.strong>

      <div className="metric-bottom">
        <span className="metric-change">
          <ArrowUpRight size={13} />
          {change}
        </span>
        <span>current account snapshot</span>
      </div>
      <div className="metric-decoration" />
    </motion.div>
  )
}

/* ---------------- ACTIVITY CHART ---------------- */

const activityData = [
  35, 48, 43, 61, 49, 68, 53, 46,
  72, 57, 83, 64, 74, 55, 88, 69,
  78, 61, 92, 73, 84, 67, 96, 76,
]

function ActivityChart() {
  const [period, setPeriod] = useState('24H')
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <motion.section
      className="panel activity-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">NETWORK TELEMETRY</span>
          <h3>Transaction activity</h3>
          <p>Illustrative transaction volume</p>
        </div>

        <select
          className="panel-select"
          value={period}
          onChange={e => setPeriod(e.target.value)}
          aria-label="Activity time period"
        >
          <option value="24H">24H</option>
          <option value="7D">7D</option>
          <option value="30D">30D</option>
        </select>
      </div>

      <div className="activity-chart">
        <div className="chart-y-labels">
          <span>800</span>
          <span>600</span>
          <span>400</span>
          <span>200</span>
          <span>0</span>
        </div>

        <div className="chart-plot">
          <div className="chart-grid-lines">
            {[0, 1, 2, 3, 4].map(line => (
              <i key={line} />
            ))}
          </div>

          <div className="chart-bars">
            {activityData.map((value, index) => (
              <motion.div
                key={`${period}-${index}`}
                className={`chart-bar-wrap ${hovered === index ? 'bar-hovered' : ''}`}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
                initial={{ height: 0 }}
                animate={{ height: `${value}%` }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.018,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className={`chart-bar ${index % 5 === 3 ? 'bar-warning' : ''}`}>
                  {hovered === index && (
                    <span className="chart-tooltip">{value * 8} events</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-x-labels">
        <span>00:00</span>
        <span>04:00</span>
        <span>08:00</span>
        <span>12:00</span>
        <span>16:00</span>
        <span>20:00</span>
        <span>24:00</span>
      </div>

      <div className="chart-legend">
        <span><i className="legend-lime" />Transaction volume</span>
        <span><i className="legend-gold" />Flagged activity</span>
      </div>
    </motion.section>
  )
}

/* ---------------- RISK DISTRIBUTION ---------------- */

function RiskRing({ transactions }: { transactions: Transaction[] }) {
  const total = transactions.length

  const counts = {
    Critical: transactions.filter(t => t.risk === 'Critical').length,
    High: transactions.filter(t => t.risk === 'High').length,
    Medium: transactions.filter(t => t.risk === 'Medium').length,
    Low: transactions.filter(t => t.risk === 'Low').length,
  }

  const values = [
    { label: 'Critical', value: total ? (counts.Critical / total) * 100 : 0, color: '#ff6868' },
    { label: 'High', value: total ? (counts.High / total) * 100 : 0, color: '#d6b36a' },
    { label: 'Medium', value: total ? (counts.Medium / total) * 100 : 0, color: '#e9d77a' },
    { label: 'Low', value: total ? (counts.Low / total) * 100 : 0, color: '#b7f34a' },
  ]

  const radius = 48
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <motion.section
      className="panel risk-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">THREAT CLASSIFICATION</span>
          <h3>Risk distribution</h3>
          <p>Share of assessed account transactions</p>
        </div>
        <button className="icon-button small-icon-button">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="risk-content">
        <div className="risk-ring">
          <svg viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,.06)"
              strokeWidth="10"
            />

            {values.map((item, index) => {
              const dash = (item.value / 100) * circumference
              const currentOffset = offset
              offset += dash

              return (
                <motion.circle
                  key={item.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="10"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  strokeLinecap="butt"
                  transform="rotate(-90 60 60)"
                  initial={{ opacity: 0, strokeDasharray: `0 ${circumference}` }}
                  animate={{
                    opacity: 1,
                    strokeDasharray: `${dash} ${circumference - dash}`,
                  }}
                  transition={{ duration: 1.1, delay: index * 0.15 }}
                />
              )
            })}
          </svg>

          <div className="risk-ring-center">
            <strong>{total.toLocaleString('en-IN')}</strong>
            <span>TRANSACTIONS</span>
          </div>
        </div>

        <div className="risk-legend">
          {values.map(item => (
            <div className="risk-legend-row" key={item.label}>
              <span>
                <i style={{ background: item.color }} />
                {item.label}
              </span>
              <strong>{item.value.toFixed(1)}%</strong>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}

/* ---------------- PRIORITY SIGNALS ---------------- */

const signals = [
  {
    title: 'Velocity spike detected',
    description: 'Singapore · 4 min ago',
    risk: 'critical',
    icon: AlertTriangle,
  },
  {
    title: 'Identity pattern mismatch',
    description: 'Frankfurt · 12 min ago',
    risk: 'high',
    icon: Fingerprint,
  },
  {
    title: 'Unusual geographic movement',
    description: 'Dubai · 21 min ago',
    risk: 'medium',
    icon: MapPin,
  },
]

function SignalList({
  onSelect,
}: {
  onSelect: (signal: string) => void
}) {
  return (
    <motion.section
      className="panel signals-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">PRIORITY SIGNALS</span>
          <h3>Attention required</h3>
        </div>
        <span className="signal-count">03</span>
      </div>

      <div className="signal-list">
        {signals.map((signal, index) => {
          const Icon = signal.icon

          return (
            <motion.button
              className={`signal-row signal-${signal.risk}`}
              key={signal.title}
              onClick={() => onSelect(signal.title)}
              whileHover={{ x: 4, backgroundColor: 'rgba(255,255,255,.035)' }}
              whileTap={{ scale: 0.99 }}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="signal-icon">
                <Icon size={17} />
              </div>

              <div className="signal-copy">
                <strong>{signal.title}</strong>
                <span>{signal.description}</span>
              </div>

              <ArrowRight size={15} className="signal-arrow" />
            </motion.button>
          )
        })}
      </div>

      <div className="signal-footer">
        <span>Illustrative intelligence feed</span>
        <span><i /> SIMULATED</span>
      </div>
    </motion.section>
  )
}

/* ---------------- TRANSACTION TABLE ---------------- */

function TransactionTable({
  onSelect,
  transactions,
}: {
  onSelect: (transaction: Transaction) => void
  transactions: Transaction[]
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [exportMessage, setExportMessage] = useState('')

  const filtered = useMemo(() => {
    return transactions.filter(transaction => {
      const matchesQuery = [
        transaction.id,
        transaction.merchant,
        transaction.location,
        transaction.category,
      ].join(' ').toLowerCase().includes(query.toLowerCase())

      const matchesFilter =
        filter === 'All' || transaction.risk === filter

      return matchesQuery && matchesFilter
    })
  }, [transactions, query, filter])

  const exportCSV = () => {
    const header = [
      'Reference',
      'Merchant',
      'Category',
      'Amount',
      'Location',
      'Time',
      'Risk',
      'Score',
    ]

    const rows = filtered.map(item => [
      item.id,
      item.merchant,
      item.category,
      item.amount,
      item.location,
      item.time,
      item.risk,
      item.score,
    ])

    const csv = [header, ...rows]
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'nioryx-transactions.csv'
    link.click()

    URL.revokeObjectURL(url)
    setExportMessage('CSV exported')
    window.setTimeout(() => setExportMessage(''), 2500)
  }

  return (
    <motion.section
      className="panel transaction-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header transaction-heading">
        <div>
          <span className="panel-eyebrow">TRANSACTION INTELLIGENCE</span>
          <h3>Priority transaction feed</h3>
          <p>Review and investigate illustrative transaction events</p>
        </div>

        <motion.button
          className="outline-button export-button"
          onClick={exportCSV}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
        >
          <Download size={15} />
          Export CSV
        </motion.button>
      </div>

      <div className="transaction-controls">
        <div className="transaction-search">
          <Search size={16} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search reference, merchant, region..."
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>

        <select
          className="table-filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          aria-label="Filter by risk"
        >
          <option>All</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>

        <span className="record-count">{filtered.length} RECORDS</span>
      </div>

      {exportMessage && (
        <motion.div
          className="export-feedback"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <CheckCircle2 size={14} />
          {exportMessage}
        </motion.div>
      )}

      <div className="table-scroll">
        <table className="transaction-table">
          <thead>
            <tr>
              <th>REFERENCE</th>
              <th>MERCHANT / ENTITY</th>
              <th>LOCATION</th>
              <th>AMOUNT</th>
              <th>RISK</th>
              <th>SCORE</th>
              <th>TIME</th>
              <th />
            </tr>
          </thead>

          <tbody>
            <AnimatePresence mode="popLayout">
              {filtered.map((item, index) => (
                <motion.tr
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ delay: index * 0.035 }}
                  onClick={() => onSelect(item)}
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter') onSelect(item)
                  }}
                >
                  <td className="reference-cell">{item.id}</td>

                  <td>
                    <strong>{item.merchant}</strong>
                    <span className="table-subtext">{item.category}</span>
                  </td>

                  <td className="location-cell">
                    <MapPin size={12} />
                    {item.location}
                  </td>

                  <td className="amount-cell">{money(item.amount)}</td>

                  <td>
                    <span className={`risk-badge risk-${item.risk.toLowerCase()}`}>
                      {item.risk}
                    </span>
                  </td>

                  <td>
                    <div className="score-cell">
                      <strong>{item.score}</strong>
                      <div className="score-track">
                        <i
                          style={{
                            width: `${item.score}%`,
                            background: item.score >= 85
                              ? '#ff6868'
                              : item.score >= 55
                                ? '#d6b36a'
                                : '#b7f34a',
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="time-cell">{item.time}</td>

                  <td>
                    <button
                      className="row-view-button"
                      aria-label={`View ${item.id}`}
                      onClick={e => {
                        e.stopPropagation()
                        onSelect(item)
                      }}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="table-empty">
            <Search size={22} />
            <strong>No matching transactions</strong>
            <span>Try a different search or risk filter.</span>
          </div>
        )}
      </div>

      <div className="table-footer">
        <span>DEMONSTRATION DATA · NOT CONNECTED TO LIVE FINANCIAL SYSTEMS</span>
        <span>Showing {filtered.length} of {transactions.length}</span>
      </div>
    </motion.section>
  )
}

/* ---------------- TRANSACTION DETAIL DRAWER ---------------- */

/* ---------------- TRANSACTION DETAIL DRAWER ---------------- */

type FraudAuditRecord = {
  audit_id: string
  transaction_id: string
  user_id: string
  risk_score: number
  risk_level: string
  reasons: string[]
  risk_factors: Record<string, unknown>[] | unknown[]
  engine_version: string
  analyzed_at: string
}

type FraudAuditListResponse = {
  total: number
  audits: FraudAuditRecord[]
}

type FraudScreenResult = {
  transaction_id: string
  risk_score: number
  risk_level: string
  reasons: string[]
  risk_factors: Record<string, unknown> | unknown[]
  engine_version: string
  disclaimer?: string
  analyzed_at?: string
  audit_id?: string
}

function TransactionDrawer({
  transaction,
  onClose,
  accessToken,
  onScreenComplete,
}: {
  transaction: Transaction | null
  onClose: () => void
  accessToken: string | null
  onScreenComplete: (result: FraudScreenResult) => void
}) {
  const [screening, setScreening] = useState(false)
  const [screenError, setScreenError] = useState('')
  const [screenResult, setScreenResult] =
    useState<FraudScreenResult | null>(null)

  const [auditHistory, setAuditHistory] =
    useState<FraudAuditRecord[]>([])
  const [auditLoading, setAuditLoading] = useState(false)
  const [auditError, setAuditError] = useState('')
  const [selectedAudit, setSelectedAudit] =
    useState<FraudAuditRecord | null>(null)
  const [auditDetailLoading, setAuditDetailLoading] =
    useState(false)

  const transactionId = transaction?.id

  // Reset the drawer when a different transaction is opened.
  // Done during render (not in an effect) to avoid an extra render pass.
  const [shownTransactionId, setShownTransactionId] = useState(transactionId)
  if (shownTransactionId !== transactionId) {
    setShownTransactionId(transactionId)
    setScreenError('')
    setScreenResult(null)
    setSelectedAudit(null)
    setAuditError('')
    setAuditHistory([])
  }

  useEffect(() => {
    if (!transactionId || !accessToken) return

    const controller = new AbortController()

    const loadAuditHistory = async () => {
      setAuditLoading(true)
      setAuditError('')

      try {
        const response = await fetch(
          `/api/v1/fraud-detection/audits?transaction_id=${encodeURIComponent(transactionId)}&limit=50`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            signal: controller.signal,
          }
        )

        const payload = await response.json()

        if (!response.ok) {
          throw new Error(
            payload?.detail ||
            payload?.error?.message ||
            'Unable to load audit history.'
          )
        }

        const data = payload as FraudAuditListResponse

        setAuditHistory(
          Array.isArray(data.audits) ? data.audits : []
        )
      } catch (error) {
        if (!controller.signal.aborted) {
          setAuditError(
            error instanceof Error
              ? error.message
              : 'Unable to load audit history.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setAuditLoading(false)
        }
      }
    }

    void loadAuditHistory()

    return () => controller.abort()
  }, [transactionId, accessToken])

  const screenTransaction = async () => {
    if (!transaction || screening) return

    // Viewing is public; running a screening is an account action.
    if (!accessToken) {
      setScreenError('Sign in to run fraud screening on this transaction.')
      return
    }

    setScreening(true)
    setScreenError('')
    setScreenResult(null)

    try {
      const response = await fetch(
        `/api/v1/fraud-detection-workflow/screen/${encodeURIComponent(transaction.id)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      )

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(
          payload?.detail ||
          payload?.error?.message ||
          'Fraud screening failed.'
        )
      }

      const result = payload as FraudScreenResult

      setScreenResult(result)
      onScreenComplete(result)

      // Refresh audit history after a new screening
      try {
        const auditResponse = await fetch(
          `/api/v1/fraud-detection/audits?transaction_id=${encodeURIComponent(transaction.id)}&limit=50`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        )

        if (auditResponse.ok) {
          const auditPayload =
            await auditResponse.json() as FraudAuditListResponse

          setAuditHistory(
            Array.isArray(auditPayload.audits)
              ? auditPayload.audits
              : []
          )
        }
      } catch {
        // Screening succeeded; history refresh is secondary.
      }
    } catch (error) {
      setScreenError(
        error instanceof Error
          ? error.message
          : 'Unable to screen transaction.'
      )
    } finally {
      setScreening(false)
    }
  }

  const loadAuditDetail = async (auditId: string) => {
    if (auditDetailLoading || !accessToken) return

    setAuditDetailLoading(true)
    setAuditError('')

    try {
      const response = await fetch(
        `/api/v1/fraud-detection/audits/${encodeURIComponent(auditId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      )

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(
          payload?.detail ||
          payload?.error?.message ||
          'Unable to load audit details.'
        )
      }

      setSelectedAudit(payload as FraudAuditRecord)
    } catch (error) {
      setAuditError(
        error instanceof Error
          ? error.message
          : 'Unable to load audit details.'
      )
    } finally {
      setAuditDetailLoading(false)
    }
  }

  const formatAuditDate = (value: string) => {
    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString()
  }

  return (
    <AnimatePresence>
      {transaction && (
        <>
          <motion.div
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="transaction-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
          >
            <div className="drawer-header">
              <div>
                <span className="panel-eyebrow">
                  TRANSACTION RECORD
                </span>
                <h2>Transaction intelligence</h2>
              </div>

              <button
                className="icon-button"
                onClick={onClose}
                aria-label="Close transaction drawer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-reference">
              <span>REFERENCE ID</span>
              <strong>{transaction.id}</strong>
            </div>

            <div className="drawer-details">
              <div>
                <span>Merchant</span>
                <strong>{transaction.merchant}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{transaction.category}</strong>
              </div>

              <div>
                <span>Amount</span>
                <strong>{money(transaction.amount)}</strong>
              </div>

              <div>
                <span>Location</span>
                <strong>{transaction.location}</strong>
              </div>

              <div>
                <span>Recorded time</span>
                <strong>{transaction.time}</strong>
              </div>

              <div>
                <span>Data environment</span>
                <strong>Authenticated API</strong>
              </div>
            </div>

            <div className="drawer-screening-section">
              <div className="panel-eyebrow">
                FRAUD INTELLIGENCE ASSESSMENT
              </div>

              <button
                className="primary-button drawer-action"
                onClick={() => void screenTransaction()}
                disabled={screening}
              >
                {screening
                  ? 'SCREENING TRANSACTION...'
                  : 'RUN FRAUD SCREENING'}
                <ArrowRight size={15} />
              </button>

              {screenError && (
                <div role="alert" className="workspace-disclaimer">
                  <AlertTriangle size={14} />
                  {screenError}
                </div>
              )}

              {screenResult && (
                <div className="screen-result">
                  <div className="drawer-reference">
                    <span>ASSESSMENT SCORE</span>
                    <strong>
                      {screenResult.risk_score} / 100
                    </strong>
                  </div>

                  <div className="drawer-details">
                    <div>
                      <span>Risk level</span>
                      <strong>{screenResult.risk_level}</strong>
                    </div>

                    <div>
                      <span>Engine version</span>
                      <strong>{screenResult.engine_version}</strong>
                    </div>

                    {screenResult.audit_id && (
                      <div>
                        <span>Audit ID</span>
                        <strong>{screenResult.audit_id}</strong>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="panel-eyebrow">
                      ASSESSMENT REASONS
                    </span>

                    {screenResult.reasons?.length ? (
                      <ul>
                        {screenResult.reasons.map(
                          (reason, index) => (
                            <li key={index}>{reason}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p>No assessment reasons returned.</p>
                    )}
                  </div>

                  <p className="workspace-disclaimer">
                    {screenResult.disclaimer ||
                      'Rule-based risk assessment, not a calibrated probability of fraud.'}
                  </p>
                </div>
              )}
            </div>

            {/* PACKAGE 6: AUDIT HISTORY */}

            <section className="drawer-screening-section">
              <div className="panel-eyebrow">
                FRAUD INTELLIGENCE / AUDIT TRAIL
              </div>

              <h3>Screening history</h3>

              <p>
                Historical assessments recorded for this transaction.
              </p>

              {auditLoading && (
                <div className="workspace-disclaimer">
                  <RefreshCw size={14} />
                  Loading audit history...
                </div>
              )}

              {auditError && (
                <div role="alert" className="workspace-disclaimer">
                  <AlertTriangle size={14} />
                  {auditError}
                </div>
              )}

              {!auditLoading &&
                !auditError &&
                auditHistory.length === 0 && (
                  <div className="workspace-disclaimer">
                    No audit records found for this transaction.
                  </div>
                )}

              {auditHistory.map((audit, index) => (
                <div
                  className="screen-result"
                  key={audit.audit_id}
                  style={{ marginTop: 14 }}
                >
                  <div className="drawer-reference">
                    <span>
                      ASSESSMENT {index + 1}
                    </span>
                    <strong>
                      {audit.risk_score} / 100
                    </strong>
                  </div>

                  <div className="drawer-details">
                    <div>
                      <span>Risk level</span>
                      <strong>{audit.risk_level}</strong>
                    </div>

                    <div>
                      <span>Engine version</span>
                      <strong>{audit.engine_version}</strong>
                    </div>

                    <div>
                      <span>Recorded</span>
                      <strong>
                        {formatAuditDate(audit.analyzed_at)}
                      </strong>
                    </div>
                  </div>

                  <button
                    className="outline-button"
                    onClick={() =>
                      void loadAuditDetail(audit.audit_id)
                    }
                    disabled={auditDetailLoading}
                  >
                    {auditDetailLoading
                      ? 'LOADING AUDIT...'
                      : 'VIEW FULL AUDIT'}
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </section>

            {/* FULL AUDIT DETAIL */}

            {selectedAudit && (
              <section className="screen-result">
                <div className="panel-eyebrow">
                  FULL AUDIT RECORD
                </div>

                <div className="drawer-reference">
                  <span>RISK SCORE</span>
                  <strong>
                    {selectedAudit.risk_score} / 100
                  </strong>
                </div>

                <div className="drawer-details">
                  <div>
                    <span>Audit ID</span>
                    <strong>{selectedAudit.audit_id}</strong>
                  </div>

                  <div>
                    <span>Transaction ID</span>
                    <strong>{selectedAudit.transaction_id}</strong>
                  </div>

                  <div>
                    <span>Risk level</span>
                    <strong>{selectedAudit.risk_level}</strong>
                  </div>

                  <div>
                    <span>Engine version</span>
                    <strong>{selectedAudit.engine_version}</strong>
                  </div>

                  <div>
                    <span>Analysis time</span>
                    <strong>
                      {formatAuditDate(selectedAudit.analyzed_at)}
                    </strong>
                  </div>
                </div>

                <div>
                  <span className="panel-eyebrow">
                    RECORDED REASONS
                  </span>

                  {selectedAudit.reasons?.length ? (
                    <ul>
                      {selectedAudit.reasons.map(
                        (reason, index) => (
                          <li key={index}>{reason}</li>
                        )
                      )}
                    </ul>
                  ) : (
                    <p>No recorded reasons.</p>
                  )}
                </div>

                <div style={{ marginTop: 20 }}>
                  <span className="panel-eyebrow">
                    RISK FACTORS
                  </span>

                  <pre
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      overflowX: 'auto',
                      fontSize: 11,
                      lineHeight: 1.6,
                      padding: 14,
                      borderRadius: 8,
                      background: 'rgba(10,12,15,0.75)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {JSON.stringify(
                      selectedAudit.risk_factors,
                      null,
                      2
                    )}
                  </pre>
                </div>

                <button
                  className="outline-button"
                  onClick={() => setSelectedAudit(null)}
                >
                  CLOSE AUDIT DETAIL
                </button>
              </section>
            )}

            <div className="drawer-notice">
              <AlertTriangle size={16} />
              <p>
                NIORYX risk scores are indicators generated by a
                rule-based engine. They are not calibrated fraud
                probabilities or automatic financial decisions.
              </p>
            </div>

            <button
              className="primary-button drawer-action"
              onClick={onClose}
            >
              CLOSE RECORD <ArrowRight size={15} />
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/* ---------------- LIGHTWEIGHT WORKSPACE VISUALS ---------------- */
function WorkspaceVisualMarker() { return null }

const workspaceDetails: Record<string, {
  eyebrow: string
  title: string
  description: string
  status: string
  icon: React.ElementType
  stats: { label: string; value: string }[]
  insights: { title: string; description: string; severity: string }[]
  component: React.ComponentType
}> = {
  'Transactions': {
    eyebrow: 'TRANSACTION INTELLIGENCE',
    title: 'The transaction engine.',
    description: 'Explore transaction pathways, connected events and illustrative financial activity.',
    status: 'NETWORK SIMULATION',
    icon: Wallet,
    stats: [
      { label: 'Sample transactions', value: '284,921' },
      { label: 'Flagged events', value: '1,284' },
      { label: 'Network nodes', value: '8,492' },
    ],
    insights: [
      { title: 'Transaction velocity anomaly', description: 'Illustrative signal · Singapore', severity: 'critical' },
      { title: 'Cross-border movement', description: 'Illustrative signal · Frankfurt', severity: 'high' },
      { title: 'Unusual payment sequence', description: 'Illustrative signal · Dubai', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Fraud intelligence': {
    eyebrow: 'FRAUD DETECTION INTELLIGENCE',
    title: 'Patterns beneath the surface.',
    description: 'A conceptual environment for examining anomalies, suspicious patterns and behavioural signals.',
    status: 'DETECTION SIMULATION',
    icon: Fingerprint,
    stats: [
      { label: 'Pattern clusters', value: '2,481' },
      { label: 'Anomaly signals', value: '384' },
      { label: 'Sample matches', value: '91.8%' },
    ],
    insights: [
      { title: 'Behavioural deviation', description: 'Illustrative model signal', severity: 'critical' },
      { title: 'Repeated identity pattern', description: 'Illustrative model signal', severity: 'high' },
      { title: 'Unusual account behaviour', description: 'Illustrative model signal', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Risk monitoring': {
    eyebrow: 'GLOBAL RISK MONITORING',
    title: 'See risk before it spreads.',
    description: 'Explore a conceptual threat radar and illustrative risk signals across the network.',
    status: 'RADAR SIMULATION',
    icon: ShieldAlert,
    stats: [
      { label: 'Critical signals', value: '17' },
      { label: 'High-risk events', value: '284' },
      { label: 'Regions monitored', value: '42' },
    ],
    insights: [
      { title: 'Critical exposure cluster', description: 'Illustrative regional signal', severity: 'critical' },
      { title: 'Elevated risk concentration', description: 'Illustrative regional signal', severity: 'high' },
      { title: 'Emerging risk movement', description: 'Illustrative regional signal', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Global activity': {
    eyebrow: 'GEOGRAPHIC INTELLIGENCE',
    title: 'Financial activity without borders.',
    description: 'Visualise illustrative cross-border activity and geographic transaction pathways.',
    status: 'GLOBAL SIMULATION',
    icon: Globe2,
    stats: [
      { label: 'Regions represented', value: '42' },
      { label: 'Illustrative routes', value: '1,842' },
      { label: 'Activity clusters', value: '86' },
    ],
    insights: [
      { title: 'Asia Pacific', description: 'Illustrative regional activity', severity: 'medium' },
      { title: 'European network', description: 'Illustrative regional activity', severity: 'high' },
      { title: 'Middle East corridor', description: 'Illustrative regional activity', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Entity network': {
    eyebrow: 'ENTITY RELATIONSHIP INTELLIGENCE',
    title: 'Discover the connections.',
    description: 'Explore conceptual relationships between accounts, identities, merchants and devices.',
    status: 'ENTITY GRAPH SIMULATION',
    icon: Network,
    stats: [
      { label: 'Entity nodes', value: '8,492' },
      { label: 'Relationships', value: '24,821' },
      { label: 'Connected clusters', value: '384' },
    ],
    insights: [
      { title: 'Shared device relationship', description: 'Illustrative entity connection', severity: 'critical' },
      { title: 'Account relationship cluster', description: 'Illustrative entity connection', severity: 'high' },
      { title: 'Merchant network connection', description: 'Illustrative entity connection', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'AI intelligence': {
    eyebrow: 'ARTIFICIAL INTELLIGENCE',
    title: 'Intelligence in motion.',
    description: 'A conceptual neural environment for model activity, explainability and anomaly analysis.',
    status: 'NEURAL SIMULATION',
    icon: BrainCircuit,
    stats: [
      { label: 'Model signals', value: '1,284' },
      { label: 'Sample confidence', value: '94.2%' },
      { label: 'Model versions', value: '08' },
    ],
    insights: [
      { title: 'Behavioural model activity', description: 'Illustrative model event', severity: 'medium' },
      { title: 'Anomaly classification', description: 'Illustrative model event', severity: 'high' },
      { title: 'Model evaluation', description: 'Illustrative model event', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Investigations': {
    eyebrow: 'INVESTIGATION STUDIO',
    title: 'Follow the evidence.',
    description: 'Explore connected case events, evidence relationships and investigation pathways.',
    status: 'CASE SIMULATION',
    icon: FileSearch,
    stats: [
      { label: 'Open sample cases', value: '04' },
      { label: 'Evidence items', value: '128' },
      { label: 'Connected entities', value: '384' },
    ],
    insights: [
      { title: 'Cross-border transaction case', description: 'Illustrative case record', severity: 'critical' },
      { title: 'Identity review case', description: 'Illustrative case record', severity: 'high' },
      { title: 'Merchant activity review', description: 'Illustrative case record', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Evidence centre': {
    eyebrow: 'DIGITAL EVIDENCE CENTRE',
    title: 'Preserve every detail.',
    description: 'Explore a conceptual evidence environment with integrity and verification indicators.',
    status: 'EVIDENCE SIMULATION',
    icon: Database,
    stats: [
      { label: 'Sample evidence items', value: '128' },
      { label: 'Integrity checks', value: '128' },
      { label: 'Evidence groups', value: '24' },
    ],
    insights: [
      { title: 'Evidence integrity check', description: 'Illustrative verification record', severity: 'medium' },
      { title: 'Transaction record attached', description: 'Illustrative evidence item', severity: 'high' },
      { title: 'Audit record available', description: 'Illustrative evidence item', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
  'Reports': {
    eyebrow: 'INTELLIGENCE ANALYTICS',
    title: 'Turn signals into clarity.',
    description: 'Explore illustrative reporting, analytics and financial intelligence summaries.',
    status: 'ANALYTICS SIMULATION',
    icon: FileText,
    stats: [
      { label: 'Sample reports', value: '28' },
      { label: 'Data dimensions', value: '64' },
      { label: 'Reporting periods', value: '12' },
    ],
    insights: [
      { title: 'Risk exposure summary', description: 'Illustrative report', severity: 'high' },
      { title: 'Transaction activity report', description: 'Illustrative report', severity: 'medium' },
      { title: 'Investigation outcome report', description: 'Illustrative report', severity: 'medium' },
    ],
    component: WorkspaceVisualMarker,
  },
}

/* ---------------- INTELLIGENCE WORKSPACE ---------------- */

function IntelligenceWorkspace({
  page,
}: {
  page: string
}) {
  const detail = workspaceDetails[page]
  const Icon = detail.icon

  const [selectedTab, setSelectedTab] = useState('Signals')
  const [sceneInfo, setSceneInfo] = useState(false)

  return (
    <motion.div
      className="workspace-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      key={page}
    >
      <div className="workspace-breadcrumb">
        <span>NIORYX</span>
        <span>/</span>
        <strong>{page.toUpperCase()}</strong>
      </div>

      <SectionHeading
        eyebrow={detail.eyebrow}
        title={detail.title}
        description={detail.description}
        action={
          <div className="workspace-status">
            <i />
            {detail.status}
          </div>
        }
      />

      <div className="workspace-stat-grid">
        {detail.stats.map((stat, i) => (
          <motion.div
            className="workspace-stat"
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </motion.div>
        ))}
      </div>

      <div className="intelligence-scene-grid">
        <section className="panel intelligence-scene-panel">
          <div className="panel-header">
            <div>
              <span className="panel-eyebrow">INTERACTIVE 3D ENVIRONMENT</span>
              <h3>{page} visualisation</h3>
              <p>Conceptual visual model · Demonstration only</p>
            </div>

            <button
              className="icon-button"
              onClick={() => setSceneInfo(!sceneInfo)}
              aria-label="Scene information"
            >
              <Eye size={17} />
            </button>
          </div>

          <div className={`intelligence-canvas intelligence-visual intelligence-visual-${page.toLowerCase().replaceAll(' ', '-')}`}>
            <div className="visual-hud-top">
              <span><i /> CONCEPTUAL SIGNAL MAP</span>
              <span>DEMONSTRATION DATA · NOT LIVE</span>
            </div>
            <div className="signal-orbit orbit-one" />
            <div className="signal-orbit orbit-two" />
            <div className="signal-core"><Icon size={27} /></div>
            <div className="signal-constellation">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} className={`signal-node node-${i + 1}`} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} className={`signal-link link-${i + 1}`} />
              ))}
            </div>
            <div className="visual-hud-bottom">
              <span>{detail.status}</span>
              <span>ILLUSTRATIVE MODEL</span>
            </div>

            <AnimatePresence>
              {sceneInfo && (
                <motion.div
                  className="scene-info-overlay"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                >
                  <button onClick={() => setSceneInfo(false)}>
                    <X size={14} />
                  </button>
                  <strong>{page} visual model</strong>
                  <p>
                    This is a conceptual 3D demonstration. Its objects and
                    movements are not connected to live transaction or
                    production intelligence data.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="scene-controls">
            <span><Icon size={14} /> {detail.status}</span>
            <span>Animated 2D intelligence visual · No 3D scene</span>
          </div>
        </section>

        <section className="panel workspace-insights-panel">
          <div className="panel-header">
            <div>
              <span className="panel-eyebrow">INTELLIGENCE FEED</span>
              <h3>Priority observations</h3>
              <p>Illustrative sample signals</p>
            </div>
            <span className="signal-count">{detail.insights.length.toString().padStart(2, '0')}</span>
          </div>

          <div className="workspace-insights">
            {detail.insights.map((insight, i) => (
              <motion.div
                key={insight.title}
                className="workspace-insight"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className={`insight-indicator insight-${insight.severity}`} />
                <div>
                  <strong>{insight.title}</strong>
                  <span>{insight.description}</span>
                </div>
                <ArrowUpRight size={15} />
              </motion.div>
            ))}
          </div>

          <div className="workspace-feed-footer">
            <span><i /> SIMULATED DATA FEED</span>
            <span>NOT LIVE</span>
          </div>
        </section>
      </div>

      <section className="panel intelligence-detail-panel">
        <div className="detail-tabs">
          {['Signals', 'Entities', 'Timeline'].map(tab => (
            <button
              key={tab}
              className={selectedTab === tab ? 'selected' : ''}
              onClick={() => setSelectedTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            className="detail-tab-content"
            key={selectedTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
          >
            {selectedTab === 'Signals' && (
              <>
                <div className="detail-row">
                  <span>Signal classification</span>
                  <strong>Illustrative anomaly indicators</strong>
                </div>
                <div className="detail-row">
                  <span>Assessment environment</span>
                  <strong>Local demonstration</strong>
                </div>
                <div className="detail-row">
                  <span>Operational status</span>
                  <strong>Conceptual visualisation</strong>
                </div>
              </>
            )}

            {selectedTab === 'Entities' && (
              <>
                <div className="detail-row">
                  <span>Entity relationship model</span>
                  <strong>Conceptual network</strong>
                </div>
                <div className="detail-row">
                  <span>Sample entities</span>
                  <strong>Accounts · Merchants · Devices</strong>
                </div>
                <div className="detail-row">
                  <span>Relationship data</span>
                  <strong>Illustrative only</strong>
                </div>
              </>
            )}

            {selectedTab === 'Timeline' && (
              <>
                <div className="detail-row">
                  <span>09:42:18</span>
                  <strong>Illustrative event received</strong>
                </div>
                <div className="detail-row">
                  <span>09:42:19</span>
                  <strong>Conceptual assessment stage</strong>
                </div>
                <div className="detail-row">
                  <span>09:42:20</span>
                  <strong>Sample signal recorded</strong>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      <div className="workspace-disclaimer">
        <AlertTriangle size={14} />
        Showing authenticated account records returned by the API.
        Risk classifications are generated by the current rule-based engine.
      </div>
    </motion.div>
  )
}

/* ---------------- GLOBAL ACTIVITY PANEL ---------------- */

function GlobalActivityPanel() {
  const regions = [
    { name: 'Asia Pacific', events: '42,891', width: '94%', level: 'ELEVATED' },
    { name: 'Europe', events: '38,214', width: '81%', level: 'HIGH' },
    { name: 'North America', events: '31,902', width: '67%', level: 'MODERATE' },
    { name: 'Middle East', events: '14,208', width: '42%', level: 'MODERATE' },
  ]

  return (
    <motion.section
      className="panel global-panel"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">GLOBAL NETWORK / SIMULATED</span>
          <h3>Geospatial intelligence</h3>
          <p>Illustrative global transaction network</p>
        </div>
        <button className="icon-button">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="global-content">
        <div className="globe-container">
          <GlobeScene />
          <div className="globe-overlay-label">
            <span><i /> GLOBAL NETWORK / SIMULATED</span>
            <span><MapPin size={12} /> 17.3850° N · 78.4867° E</span>
          </div>
          <div className="globe-holo-card holo-card-a"><small>GLOBAL ROUTES</small><b>08,492</b><i>+12.8%</i></div>
          <div className="globe-holo-card holo-card-b"><small>NETWORK SIGNAL</small><b>ACTIVE</b><i>SIMULATED</i></div>
        </div>

        <div className="regional-activity">
          <span className="panel-eyebrow">REGIONAL ACTIVITY / 24H</span>

          {regions.map((region, i) => (
            <div className="region-row" key={region.name}>
              <div className="region-top">
                <strong>{region.name}</strong>
                <span>{region.events} events</span>
              </div>

              <div className="region-track">
                <motion.i
                  initial={{ width: 0 }}
                  animate={{ width: region.width }}
                  transition={{ duration: 1, delay: i * 0.12 }}
                />
              </div>

              <span className="region-level">{region.level}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}

/* ---------------- SEARCH OVERLAY ---------------- */

function SearchOverlay({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean
  onClose: () => void
  onNavigate: (page: string) => void
}) {
  const [query, setQuery] = useState('')

  const closeSearch = () => {
    setQuery('')
    onClose()
  }

  const results = navItems.filter(item =>
    item.name.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeSearch}
        >
          <motion.div
            className="search-dialog"
            initial={{ opacity: 0, y: -20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={event => event.stopPropagation()}
          >
            <div className="search-dialog-input">
              <Search size={20} />
              <input
                autoFocus
                placeholder="Search NIORYX workspace..."
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              <button onClick={closeSearch}>ESC</button>
            </div>

            <div className="search-results">
              <span className="panel-eyebrow">WORKSPACE NAVIGATION</span>

              {results.map(item => {
                const Icon = item.icon

                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      onNavigate(item.name)
                      closeSearch()
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.name}</span>
                    <ArrowUpRight size={14} />
                  </button>
                )
              })}

              {results.length === 0 && (
                <p className="search-no-results">
                  No matching workspace sections.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}


/* ---------------- OVERVIEW DASHBOARD ---------------- */

function OverviewDashboard({
  onSelectTransaction,
  onNavigate,
  onRefresh,
  refreshing,
  transactions,
}: {
  onSelectTransaction: (transaction: Transaction) => void
  onNavigate: (page: string) => void
  onRefresh: () => void
  refreshing: boolean
  transactions: Transaction[]
}) {
  const [period, setPeriod] = useState('Last 24 hours')

  const flaggedTransactions = transactions.filter(
    transaction => transaction.risk !== 'Low'
  )

  const highRiskTransactions = transactions.filter(
    transaction =>
      transaction.risk === 'High' || transaction.risk === 'Critical'
  )

  const flaggedValue = flaggedTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  )

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount)

  return (
    <motion.div
      className="dashboard-page"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <div className="dashboard-topline">
        <span className="eyebrow"><i /> SYSTEM OVERVIEW / ACCOUNT DATA</span>

        <motion.button
          className="outline-button"
          onClick={onRefresh}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
        >
          <RefreshCw size={14} className={refreshing ? 'refresh-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh view'}
        </motion.button>
      </div>

      <div className="dashboard-title-row">
        <div>
          <h1>Intelligence, <span>in focus.</span></h1>
          <p>A clearer view of financial activity, emerging risk and signals that matter.</p>
        </div>

        <label className="period-select-wrap">
          <Clock3 size={14} />
          <select value={period} onChange={e => setPeriod(e.target.value)}>
            <option>Last 24 hours</option>
            <option>Last 7 days</option>
            <option>Last 30 days</option>
          </select>
          <ChevronDown size={13} />
        </label>
      </div>

      <div className="demo-banner">
        <AlertTriangle size={16} />
        <strong>DEMONSTRATION DATA</strong>
        <span>
          All figures and risk classifications are illustrative and are not connected to live financial systems.
        </span>
      </div>

      <motion.div className="metrics-grid" variants={stagger}>
        <MetricCard
          label="Transactions loaded"
          value={transactions.length.toLocaleString('en-IN')}
          change="API records"
          icon={Activity}
          accent="lime"
          index={0}
        />

        <MetricCard
          label="Flagged transactions"
          value={flaggedTransactions.length.toLocaleString('en-IN')}
          change="Non-low risk"
          icon={ShieldAlert}
          accent="gold"
          index={1}
        />

        <MetricCard
          label="Flagged transaction value"
          value={formatINR(flaggedValue)}
          change="Combined amount"
          icon={CircleDollarSign}
          accent="white"
          index={2}
        />

        <MetricCard
          label="High-risk transactions"
          value={highRiskTransactions.length.toLocaleString('en-IN')}
          change="High / critical"
          icon={Zap}
          accent="red"
          index={3}
        />
      </motion.div>

      <div className="dashboard-primary-grid">
        <GlobalActivityPanel />

        <SignalList
          onSelect={() => onNavigate('Fraud intelligence')}
        />
      </div>

      <div className="dashboard-secondary-grid">
        <ActivityChart />
        <RiskRing transactions={transactions} />
      </div>

      <TransactionTable
        onSelect={onSelectTransaction}
        transactions={transactions}
      />

      <motion.div
        className="dashboard-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <span>NIORYX INTELLIGENCE PLATFORM</span>
        <span>INSPIRED BY TIMELESS VALUES. ENGINEERED FOR THE FUTURE.</span>
        <span>CREATED BY VINAY KONDA REDDY · AVYRNEX LABS</span>
      </motion.div>
    </motion.div>
  )
}


/* ---------------- TRANSACTION PAGE ---------------- */

function TransactionsPage({
  onSelectTransaction,
  transactions,
}: {
  onSelectTransaction: (transaction: Transaction) => void
  transactions: Transaction[]
}) {
  const flaggedCount = transactions.filter(
    transaction => transaction.risk !== 'Low'
  ).length

  const highRiskCount = transactions.filter(
    transaction =>
      transaction.risk === 'High' || transaction.risk === 'Critical'
  ).length

  return (
    <motion.div
      className="workspace-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <SectionHeading
        eyebrow="TRANSACTION INTELLIGENCE"
        title={<>Every movement. <span>Every signal.</span></>}
        description="Examine authenticated account transactions, risk classifications and transaction pathways."
      />

      <div className="workspace-stat-grid">
        <div className="workspace-stat">
          <span>Transactions loaded</span>
          <strong>{transactions.length.toLocaleString('en-IN')}</strong>
        </div>

        <div className="workspace-stat">
          <span>Flagged transactions</span>
          <strong>{flaggedCount.toLocaleString('en-IN')}</strong>
        </div>

        <div className="workspace-stat">
          <span>High / critical records</span>
          <strong>{highRiskCount.toLocaleString('en-IN')}</strong>
        </div>
      </div>

      <TransactionTable
        onSelect={onSelectTransaction}
        transactions={transactions}
      />

      <div className="workspace-disclaimer">
        <AlertTriangle size={14} />
        Demonstration records only. No live payment network is connected.
      </div>
    </motion.div>
  )
}


/* ---------------- AUTHENTICATION ---------------- */

function SignIn({
  onLogin,
  onClose,
}: {
  onLogin: (token: string) => void
  onClose?: () => void
}) {
  type AuthMode = 'login' | 'register' | 'forgot' | 'resend'
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const resetMessages = () => {
    setError('')
    setMessage('')
  }

  const switchMode = (next: AuthMode) => {
    resetMessages()
    setPassword('')
    setConfirmPassword('')
    setMode(next)
  }

  const readError = (
    payload: {
      error?: { message?: string }
      detail?: string
      message?: string
    } | null | undefined,
    fallback: string
  ) =>
    payload?.error?.message || payload?.detail || payload?.message || fallback

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    resetMessages()
    setLoading(true)

    try {
      if (mode === 'register') {
        if (password.length < 12) {
          throw new Error('Your password must contain at least 12 characters.')
        }
        if (password !== confirmPassword) {
          throw new Error('The passwords do not match.')
        }

        const response = await fetch('/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(readError(payload, 'Registration failed. Please try again.'))
        setMessage(payload?.message || 'Account created. Check your email for the verification link.')
        setMode('login')
        setPassword('')
        setConfirmPassword('')
        return
      }

      if (mode === 'forgot' || mode === 'resend') {
        const endpoint = mode === 'forgot' ? '/auth/forgot-password' : '/auth/resend-verification'
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(readError(payload, 'Unable to process your request. Please try again.'))
        setMessage(payload?.message || (mode === 'forgot'
          ? 'If an eligible account exists, password-reset instructions will be sent.'
          : 'If an eligible account exists, verification instructions will be sent.'))
        return
      }

      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || typeof payload.access_token !== 'string') {
        throw new Error(readError(payload, 'Sign-in failed. Check your credentials and try again.'))
      }

      const verifyResponse = await fetch('/auth/me', {
        method: 'GET',
        headers: { Authorization: `Bearer ${payload.access_token}` },
      })
      if (!verifyResponse.ok) {
        if (verifyResponse.status === 403) {
          throw new Error('Your email may not be verified yet. Use Resend verification to request a new link.')
        }
        throw new Error('Your session could not be verified. Please sign in again.')
      }
      onLogin(payload.access_token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to NIORYX.')
    } finally {
      setLoading(false)
    }
  }

  const title = mode === 'register' ? 'CREATE ACCOUNT'
    : mode === 'forgot' ? 'RESET PASSWORD'
    : mode === 'resend' ? 'EMAIL VERIFICATION'
    : 'SECURE ACCESS / NX-001'

  const submitLabel = mode === 'register' ? 'CREATE SECURE ACCOUNT'
    : mode === 'forgot' ? 'REQUEST RESET LINK'
    : mode === 'resend' ? 'RESEND VERIFICATION'
    : 'SECURE SIGN IN'

  return (
    <motion.main
      className="intro-screen observer-intro nx-awakening"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '32px 20px', position: 'relative' }}
    >
      <div className="nx-awakening-grid" />
      <div className="nx-awakening-vignette" />
      <div className="nx-awakening-beam" />

      <div style={{ position: 'absolute', top: 28, left: 32, display: 'flex', alignItems: 'center', gap: 12 }}>
        <NMark size={42} animated />
        <span style={{ color: '#d8d5c9', fontSize: 11, letterSpacing: '2px' }}>
          AVYRNEX LABS / PROJECT 001
        </span>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        style={{
          position: 'relative', zIndex: 2, width: '100%', maxWidth: 430,
          padding: '42px 36px', background: 'rgba(12, 15, 18, 0.88)',
          border: '1px solid rgba(205, 185, 125, 0.24)', borderRadius: 12,
          boxShadow: '0 24px 90px rgba(0,0,0,0.42)', backdropFilter: 'blur(18px)',
        }}
      >
        <div style={{ color: '#cbb77c', fontSize: 10, letterSpacing: '3px', marginBottom: 14 }}>
          {title}
        </div>
        <h1 style={{ color: '#f2eee3', fontSize: 34, letterSpacing: '5px', margin: '0 0 8px' }}>
          NIORYX<span style={{ color: '#cbb77c' }}>.</span>
        </h1>
        <p style={{ color: '#999b9d', fontSize: 13, margin: '0 0 30px' }}>
          {mode === 'register' ? 'Create your secure intelligence workspace account.'
            : mode === 'forgot' ? 'Request a secure password-reset link.'
            : mode === 'resend' ? 'Request a new email-verification link.'
            : 'Sign in to your intelligence workspace.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
            EMAIL ADDRESS
          </label>
          <input
            type="email" autoComplete="username" required value={email}
            onChange={event => setEmail(event.target.value)} placeholder="name@company.com"
            style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 22,
              color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
              borderRadius: 5, outlineColor: '#cbb77c' }}
          />

          {(mode === 'login' || mode === 'register') && <>
            <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
              PASSWORD
            </label>
            <input
              type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required minLength={mode === 'register' ? 12 : undefined} value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 12 characters' : 'Enter your password'}
              style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 20,
                color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
                borderRadius: 5, outlineColor: '#cbb77c' }}
            />
          </>}

          {mode === 'register' && <>
            <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
              CONFIRM PASSWORD
            </label>
            <input
              type="password" autoComplete="new-password" required minLength={12}
              value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)}
              placeholder="Confirm your password"
              style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 20,
                color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
                borderRadius: 5, outlineColor: '#cbb77c' }}
            />
            <p style={{ color: '#888e8f', fontSize: 11, marginTop: -8, marginBottom: 18 }}>
              Use at least 12 characters. Email verification is required before access.
            </p>
          </>}

          {error && <div role="alert" style={{ color: '#ff9b91', fontSize: 12, lineHeight: 1.5, marginBottom: 16 }}>{error}</div>}
          {message && <div role="status" style={{ color: '#b7f34a', fontSize: 12, lineHeight: 1.5, marginBottom: 16 }}>{message}</div>}

          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '15px', border: '1px solid #d0bd83',
              borderRadius: 5, background: loading ? '#817650' : '#cbb77c', color: '#111310',
              fontSize: 11, fontWeight: 700, letterSpacing: '2px', cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'PROCESSING...' : submitLabel}
          </button>
        </form>

        {mode === 'login' && <GoogleSignIn onLogin={onLogin} />}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20, textAlign: 'center' }}>
          {mode === 'login' && <>
            <button type="button" onClick={() => switchMode('forgot')} style={authLinkStyle}>FORGOT PASSWORD?</button>
            <button type="button" onClick={() => switchMode('resend')} style={authLinkStyle}>RESEND EMAIL VERIFICATION</button>
            <button type="button" onClick={() => switchMode('register')} style={authLinkStyle}>CREATE AN ACCOUNT</button>
          </>}
          {mode !== 'login' && <button type="button" onClick={() => switchMode('login')} style={authLinkStyle}>← BACK TO SIGN IN</button>}
          {onClose && <button type="button" onClick={onClose} style={authLinkStyle}>← BACK TO LIVE DASHBOARD</button>}
        </div>

        <p style={{ color: '#777d7e', fontSize: 10, textAlign: 'center', margin: '24px 0 0', letterSpacing: '1px' }}>
          VERIFIED ACCOUNT ACCESS ONLY
        </p>
      </motion.section>
    </motion.main>
  )
}

const authLinkStyle: React.CSSProperties = {
  background: 'transparent', border: 'none', color: '#cbb77c', cursor: 'pointer',
  fontSize: 10, letterSpacing: '1.4px', padding: '4px 8px',
}

/* ---------------- MAIN APPLICATION ---------------- */

/* ---------------- SIDEBAR ---------------- */

function Sidebar({
  active,
  onNavigate,
  open,
  onClose,
}: {
  active: string
  onNavigate: (page: string) => void
  open: boolean
  onClose: () => void
}) {
  const groups = ['WORKSPACE', 'INTELLIGENCE', 'OPERATIONS']

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={`sidebar ${open ? 'sidebar-open' : ''}`}
        initial={{ x: -30, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="sidebar-brand">
          <NMark size={43} />
          <div>
            <strong>NIORYX.</strong>
            <span>BY AVYRNEX LABS</span>
            <small className="sidebar-brand-creator">
              CREATED BY VINAY KONDA REDDY
            </small>
          </div>
        </div>

        <div className="sidebar-scroll">
          {groups.map(group => (
            <div className="nav-group" key={group}>
              <span className="nav-group-label">{group}</span>

              {navItems
                .filter(item => item.group === group)
                .map(item => {
                  const Icon = item.icon
                  const selected = active === item.name

                  return (
                    <motion.button
                      key={item.name}
                      className={`nav-item ${selected ? 'active' : ''}`}
                      onClick={() => {
                        onNavigate(item.name)
                        onClose()
                      }}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Icon size={17} strokeWidth={1.7} />
                      <span>{item.name}</span>
                      {item.count && (
                        <small className="nav-count">{item.count}</small>
                      )}
                      {selected && <i className="nav-active-indicator" />}
                    </motion.button>
                  )
                })}
            </div>
          ))}
        </div>

        <div className="sidebar-security">
          <div className="security-icon">
            <LockKeyhole size={17} />
          </div>
          <div>
            <strong>Secure workspace</strong>
            <span>Local preview session</span>
          </div>
          <span className="security-status" />
        </div>

        <div className="sidebar-footer">
          <span>NIORYX PLATFORM</span>
          <span>BUILD 001.0.0</span>
        </div>
      </motion.aside>
    </>
  )
}

/* ---------------- TOP BAR ---------------- */

function Topbar({
  onMenu,
  onSearch,
  onLogout,
  signedIn,
  onSignIn,
}: {
  onMenu: () => void
  onSearch: () => void
  onLogout: () => void
  signedIn: boolean
  onSignIn: () => void
}) {
  const [time, setTime] = useState(new Date())
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-button mobile-menu" onClick={onMenu}>
          <Menu size={19} />
        </button>
        <span className="topbar-breadcrumb">NIORYX</span>
        <span className="breadcrumb-separator">/</span>
        <span className="topbar-current">INTELLIGENCE WORKSPACE</span>
      </div>

      <div className="topbar-right">
        <div className="environment-status">
          <i />
          <span>DEMO ENVIRONMENT</span>
        </div>

        <div className="topbar-clock">
          <Clock3 size={14} />
          <span>{time.toLocaleTimeString('en-GB')}</span>
        </div>

        <button
          className="icon-button"
          aria-label="Search"
          onClick={onSearch}
        >
          <Search size={17} />
        </button>

        <div className="topbar-popover-wrap">
          <button
            className="icon-button notification-button"
            aria-label="Notifications"
            onClick={() => {
              setNotificationsOpen(!notificationsOpen)
              setProfileOpen(false)
            }}
          >
            <Bell size={17} />
            <i />
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                className="topbar-popover"
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <div className="popover-heading">
                  <strong>Notifications</strong>
                  <span>03</span>
                </div>

                <div className="notification-item">
                  <AlertTriangle size={16} />
                  <div>
                    <strong>Critical signal detected</strong>
                    <span>Illustrative transaction alert</span>
                  </div>
                </div>

                <div className="notification-item">
                  <ShieldCheck size={16} />
                  <div>
                    <strong>System integrity</strong>
                    <span>Local preview environment active</span>
                  </div>
                </div>

                <div className="notification-item">
                  <Activity size={16} />
                  <div>
                    <strong>Intelligence update</strong>
                    <span>Demonstration data refreshed</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!signedIn ? (
          <button className="outline-button" onClick={onSignIn}>
            Sign in
          </button>
        ) : (
          <button className="outline-button" onClick={onLogout}>
            Sign out
          </button>
        )}

        {signedIn && (
        <div className="topbar-popover-wrap">
          <button
            className="profile-button"
            onClick={() => {
              setProfileOpen(!profileOpen)
              setNotificationsOpen(false)
            }}
          >
            VK
            <ChevronDown size={12} />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                className="topbar-popover profile-popover"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <strong>Authenticated workspace</strong>
                <span>NIORYX secure session</span>
                <button
                  onClick={() => {
                    setProfileOpen(false)
                    onLogout()
                  }}
                >
                  Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}
      </div>
    </header>
  )
}




export default function App() {
  const [, setLastFraudScreenResult] =
    useState<FraudScreenResult | null>(null)
  const [showIntro, setShowIntro] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    sessionStorage.getItem('nioryx_access_token')
  )
  const [liveTransactions, setLiveTransactions] = useState<Transaction[]>([])
  const [activePage, setActivePage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null)

  const [transactionLoading, setTransactionLoading] = useState(false)
  const [transactionError, setTransactionError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  

  // The dashboard is public. The sign-in screen opens only when asked for.
  const [signInOpen, setSignInOpen] = useState(false)

  const enterDashboard = () => setShowIntro(false)
  const handleLogout = () => {
    const token = accessToken
    sessionStorage.removeItem('nioryx_access_token')
    setAccessToken(null)
    setSelectedTransaction(null)
    setTransactionError(null)
    setActivePage('Overview')

    // Also end the session on the server (best effort).
    if (token) {
      void fetch('/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
  }

  // The live transaction feed is public. When signed in, the token is sent
  // so the backend can apply account-specific rules.
  useEffect(() => {
    const controller = new AbortController()

    const loadTransactions = async () => {
      setTransactionLoading(true)
      setTransactionError(null)

      try {
        const response = await fetch(
          '/api/v1/transactions?page=1&page_size=100',
          {
            method: 'GET',
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
            signal: controller.signal,
          }
        )

        if (response.status === 401 && accessToken) {
          // Expired or revoked session: drop it and fall back to the
          // public feed (this effect re-runs once the token is cleared).
          sessionStorage.removeItem('nioryx_access_token')
          setAccessToken(null)
          setTransactionError(
            'Your session has expired. Showing the public live feed. Sign in again to use account features.'
          )
          setTransactionLoading(false)
          return
        }

        const payload = await response.json()

        if (!response.ok) {
          throw new Error(
            payload?.error?.message ||
            payload?.detail ||
            'Unable to load transactions.'
          )
        }

        if (!Array.isArray(payload.transactions)) {
          throw new Error(
            'The server returned an unexpected transaction response.'
          )
        }

        const rows = payload.transactions as Array<{
          transaction_id: string
          merchant: string
          amount: number
          location: string
          timestamp: string
          risk_score?: number | null
          risk_level?: string | null
        }>

        const mappedTransactions: Transaction[] = rows.map(item => {
        const score = Number(item.risk_score ?? 0)

          const level = item.risk_level
            ? String(item.risk_level).toUpperCase()
            : score >= 75
              ? 'CRITICAL'
              : score >= 50
                ? 'HIGH'
                : score >= 25
                  ? 'MEDIUM'
                  : 'LOW'

          const risk: Risk =
            level === 'CRITICAL' ? 'Critical' :
            level === 'HIGH' ? 'High' :
            level === 'MEDIUM' ? 'Medium' :
            'Low'

          const date = new Date(item.timestamp)

          return {
            id: String(item.transaction_id),
            merchant: String(item.merchant),
          category: 'Uncategorized',
          amount: Number(item.amount),
          location: String(item.location),
          time: Number.isNaN(date.getTime())
            ? '—'
            : date.toLocaleString(),
          risk,
          score,
        }
     })

        setLiveTransactions(mappedTransactions)
      } catch (error) {
        if (!controller.signal.aborted) {
          setTransactionError(
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred while loading transactions.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setTransactionLoading(false)
        }
      }
    }

    void loadTransactions()

    return () => controller.abort()
  }, [accessToken, refreshVersion])

  const refreshTransactions = () => {
    if (!transactionLoading) {
      setRefreshVersion(value => value + 1)
    }
  }

  const navigate = (page: string) => {
    setActivePage(page)
    setSidebarOpen(false)
  }

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault()
        setSearchOpen(value => !value)
      }

      if (event.key === 'Escape') {
        setSearchOpen(false)
        setSidebarOpen(false)
        setSelectedTransaction(null)
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div className="nioryx-app">
      <GoldenCursor />

      <AnimatePresence mode="wait">
        {showIntro ? (
          <Intro
            key="nioryx-intro"
            onEnter={enterDashboard}
          />
        ) : signInOpen && !accessToken ? (
          <SignIn
            key="nioryx-sign-in"
            onLogin={(token) => {
              sessionStorage.setItem('nioryx_access_token', token)
              setAccessToken(token)
              setTransactionError(null)
              setSignInOpen(false)
            }}
            onClose={() => setSignInOpen(false)}
          />
        ) : (
          <motion.div
            key="nioryx-dashboard"
            className="app-shell"
            initial={{ opacity: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.7 }}
          >
            <div className="ambient-background">
              <i />
              <i />
              <i />
            </div>

            <Sidebar
              active={activePage}
              onNavigate={navigate}
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />

            <main className="main-content">
              <Topbar
                onMenu={() => setSidebarOpen(true)}
                onSearch={() => setSearchOpen(true)}
                onLogout={handleLogout}
                signedIn={Boolean(accessToken)}
                onSignIn={() => setSignInOpen(true)}
              />

              <div className="page-content">
                <AnimatePresence mode="wait">
                  {activePage === 'Overview' ? (
                    <OverviewDashboard
                      key="overview"
                      onSelectTransaction={setSelectedTransaction}
                      onNavigate={navigate}
                      onRefresh={refreshTransactions}
                      refreshing={transactionLoading}
                      transactions={liveTransactions}
                    />
                  ) : activePage === 'Transactions' ? (
                    <TransactionsPage
                      key="transactions"
                      onSelectTransaction={setSelectedTransaction}
                      transactions={liveTransactions}
                    />
                  ) : activePage === 'Dataset Intelligence' ? (
                    <DatasetIntelligence key="dataset-intelligence" />
                  ) : (
                    <IntelligenceWorkspace
                      key={activePage}
                      page={activePage}
                    />
                  )}
                </AnimatePresence>

                {transactionLoading && (
                  <div role="status" className="workspace-disclaimer">
                    Loading live transaction records...
                  </div>
                )}

                {transactionError && (
                  <div role="alert" className="workspace-disclaimer">
                    <AlertTriangle size={14} />
                    {transactionError}
                    <button
                      className="outline-button"
                      onClick={refreshTransactions}
                      disabled={transactionLoading}
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!transactionLoading &&
                  !transactionError &&
                  liveTransactions.length === 0 && (
                    <div className="workspace-disclaimer">
                      No transaction records have been returned by the API.
                    </div>
                  )}
              </div>
            </main>

            <TransactionDrawer
              transaction={selectedTransaction}
              onClose={() => setSelectedTransaction(null)}
              accessToken={accessToken}
              onScreenComplete={(result) => {
                setLastFraudScreenResult(result)
                setRefreshVersion(value => value + 1)
              }}
            />

            <SearchOverlay
              open={searchOpen}
              onClose={() => setSearchOpen(false)}
              onNavigate={navigate}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}




