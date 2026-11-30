import { OrbitControls, Stars } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { Earth } from './Earth'

export function GlobeScene() {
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
