import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Cottage3D, PineTree3D } from './ChristmasVillage3D';
import { SantaFigure } from './SantaSleigh3D';
import { SnowParticles3D } from './SnowParticles3D';

interface SnowGlobeWorldProps {
  snowActive: boolean;
  shakeCount: number;
  reducedMotion: boolean;
}

const SnowGlobeWorld: React.FC<SnowGlobeWorldProps> = ({
  snowActive,
  shakeCount,
  reducedMotion,
}) => {
  const globeRef = useRef<THREE.Group>(null);
  const swirlBoostRef = useRef(0);
  const shakeTimerRef = useRef(0);

  useEffect(() => {
    if (shakeCount > 0) {
      swirlBoostRef.current = 1.6;
      shakeTimerRef.current = 0.7;
    }
  }, [shakeCount]);

  useFrame((_, delta) => {
    if (!globeRef.current || reducedMotion) return;
    if (shakeTimerRef.current > 0) {
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - delta);
      const decay = shakeTimerRef.current / 0.7;
      globeRef.current.rotation.z = Math.sin(shakeTimerRef.current * 36) * 0.1 * decay;
      globeRef.current.position.y = Math.abs(Math.sin(shakeTimerRef.current * 18)) * 0.12 * decay;
    } else {
      globeRef.current.rotation.z = THREE.MathUtils.lerp(globeRef.current.rotation.z, 0, 0.1);
      globeRef.current.position.y = THREE.MathUtils.lerp(globeRef.current.position.y, 0, 0.1);
    }
  });

  return (
    <>
      <color attach="background" args={['#2f0f1a']} />
      <ambientLight intensity={0.6} color="#FFF8F0" />
      <hemisphereLight args={['#FFF8F0', '#651D32', 0.7]} />
      <directionalLight position={[4, 6, 5]} intensity={1.55} color="#FFF8F0" castShadow />
      <pointLight position={[-3, 2, 3]} color="#D4B16A" intensity={1.4} distance={10} />
      <pointLight position={[0, -0.3, 0.8]} color="#ffd89a" intensity={1.2} distance={5} />

      <group ref={globeRef}>
        {/* Miniature Snowy Ground Disc */}
        <mesh position={[0, -0.58, 0]} receiveShadow>
          <cylinderGeometry args={[1.66, 1.38, 0.56, 40]} />
          <meshStandardMaterial color="#FFF8F0" roughness={0.94} />
        </mesh>
        <mesh position={[0, -0.32, 0]} scale={[1.66, 0.18, 1.66]} receiveShadow>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#FFF8F0" roughness={0.94} />
        </mesh>

        {/* Miniature Christmas Village Inside Globe */}
        <Cottage3D
          position={[-0.42, -0.3, -0.25]}
          rotationY={0.38}
          scale={0.56}
          wallColor="#FFF8F0"
          roofColor="#A51F38"
          reducedMotion={reducedMotion}
        />
        <PineTree3D position={[0.62, -0.3, -0.35]} scale={0.58} withLights />
        <PineTree3D position={[-0.95, -0.3, 0.2]} scale={0.42} />
        <PineTree3D position={[0.92, -0.3, 0.26]} scale={0.4} />

        {/* Miniature Santa Figure */}
        <SantaFigure position={[0.38, -0.28, 0.52]} scale={0.55} rotationY={-0.35} />

        {/* Wrapped Presents */}
        <mesh position={[-0.1, -0.18, 0.65]}>
          <boxGeometry args={[0.24, 0.24, 0.24]} />
          <meshStandardMaterial color="#A51F38" roughness={0.4} />
        </mesh>
        <mesh position={[0.14, -0.21, 0.72]}>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.55} roughness={0.28} />
        </mesh>

        {/* Swirling Snow Particles Inside Sphere */}
        <SnowParticles3D
          count={220}
          size={0.055}
          speed={0.52}
          active={snowActive}
          sphereRadius={1.72}
          swirlBoostRef={swirlBoostRef}
          reducedMotion={reducedMotion}
        />

        {/* Glass Sphere with Specular Highlights */}
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[1.88, 48, 48]} />
          <meshPhysicalMaterial
            color="#FFF8F0"
            transparent
            opacity={0.18}
            roughness={0.08}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.06}
            reflectivity={0.95}
            depthWrite={false}
          />
        </mesh>

        {/* Champagne Gold Collar Ring */}
        <mesh position={[0, -0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.52, 0.08, 16, 48]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Beveled Burgundy Pedestal */}
        <mesh position={[0, -1.32, 0]} castShadow>
          <cylinderGeometry args={[1.48, 1.72, 0.72, 48]} />
          <meshStandardMaterial color="#651D32" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, -1.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.7, 0.06, 12, 48]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>

      <OrbitControls
        enablePan={false}
        minDistance={4.2}
        maxDistance={7.6}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 1.85}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.55}
      />
    </>
  );
};

interface SnowGlobeScene3DProps {
  snowActive: boolean;
  shakeCount: number;
  reducedMotion?: boolean;
}

export const SnowGlobeScene3D: React.FC<SnowGlobeScene3DProps> = ({
  snowActive,
  shakeCount,
  reducedMotion = false,
}) => {
  return (
    <div className="relative h-80 w-full max-w-md sm:h-96 rounded-3xl overflow-hidden border-2 border-[#D4B16A]/55 shadow-[0_24px_60px_-15px_rgba(101,29,50,0.45)]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.8, 5.4], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <SnowGlobeWorld
          snowActive={snowActive}
          shakeCount={shakeCount}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
};

export default SnowGlobeScene3D;
