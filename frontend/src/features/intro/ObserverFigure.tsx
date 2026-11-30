import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/* ---------------- NIORYX: 3D INTELLIGENCE UNIVERSE ---------------- */

export function ObserverFigure() {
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
