import { Line, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/* ---------------- 3D EARTH ---------------- */


export function Earth() {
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
