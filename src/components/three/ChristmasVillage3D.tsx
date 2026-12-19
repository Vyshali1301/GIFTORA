import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SnowParticles3D } from './SnowParticles3D';
import { SantaSleigh3D } from './SantaSleigh3D';

/**
 * Storybook pine tree with layered foliage, snow dusting, and optional warm lights.
 */
export const PineTree3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  withLights?: boolean;
}> = ({ position, scale = 1, withLights = false }) => {
  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.13, 0.5, 8]} />
        <meshStandardMaterial color="#4a2c2a" roughness={0.9} />
      </mesh>
      {/* 3 Layered Pine Tiers with Snow Cap */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <coneGeometry args={[0.62, 0.85, 8]} />
        <meshStandardMaterial color="#556b50" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.88, 0]}>
        <coneGeometry args={[0.48, 0.28, 8]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.24, 0]} castShadow>
        <coneGeometry args={[0.48, 0.78, 8]} />
        <meshStandardMaterial color="#6a8164" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.38, 0]}>
        <coneGeometry args={[0.36, 0.24, 8]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.72, 0]} castShadow>
        <coneGeometry args={[0.32, 0.65, 8]} />
        <meshStandardMaterial color="#82977B" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.88, 0]}>
        <coneGeometry args={[0.21, 0.22, 8]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.95} />
      </mesh>

      {/* Warm Ornaments & Topper Star */}
      {withLights && (
        <>
          <mesh position={[0, 2.08, 0]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial
              color="#FFF8F0"
              emissive="#D4B16A"
              emissiveIntensity={2.8}
            />
          </mesh>
          {[
            [0.34, 0.78, 0.28, '#A51F38'],
            [-0.28, 0.85, 0.34, '#D4B16A'],
            [0.24, 1.24, -0.25, '#D4B16A'],
            [-0.22, 1.32, 0.22, '#F3DDE1'],
            [0.18, 1.65, 0.16, '#A51F38'],
          ].map(([lx, ly, lz, col], i) => (
            <mesh key={i} position={[lx as number, ly as number, lz as number]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial
                color={col as string}
                emissive={col === '#D4B16A' ? '#ffdca0' : (col as string)}
                emissiveIntensity={1.6}
              />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
};

/**
 * Storybook snow-roofed cottage with glowing warm windows and gentle chimney smoke.
 */
export const Cottage3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  wallColor?: string;
  roofColor?: string;
  reducedMotion?: boolean;
}> = ({
  position,
  rotationY = 0,
  scale = 1,
  wallColor = '#FFF8F0',
  roofColor = '#651D32',
  reducedMotion = false,
}) => {
  const puff1 = useRef<THREE.Mesh>(null);
  const puff2 = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (puff1.current) {
      const cycle = (t * 0.45) % 1;
      puff1.current.position.y = 1.9 + cycle * 0.9;
      puff1.current.position.x = 0.42 + Math.sin(t + cycle * 3) * 0.08;
      puff1.current.scale.setScalar(0.7 + cycle * 0.8);
    }
    if (puff2.current) {
      const cycle = (t * 0.45 + 0.5) % 1;
      puff2.current.position.y = 1.9 + cycle * 0.9;
      puff2.current.position.x = 0.42 + Math.cos(t + cycle * 3) * 0.08;
      puff2.current.scale.setScalar(0.65 + cycle * 0.75);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Stone Base Foundation */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.68, 0.16, 1.38]} />
        <meshStandardMaterial color="#8c7a7e" roughness={0.95} />
      </mesh>
      {/* Cottage Walls */}
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 1.0, 1.24]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>

      {/* Pitched Roof */}
      <mesh position={[0, 1.48, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.28, 0.95, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.72} />
      </mesh>
      {/* Thick Snow Blanket on Roof */}
      <mesh position={[0, 1.56, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.22, 0.82, 4]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.95} />
      </mesh>

      {/* Chimney */}
      <mesh position={[0.42, 1.62, -0.22]} castShadow>
        <boxGeometry args={[0.24, 0.58, 0.24]} />
        <meshStandardMaterial color="#7b3c4b" roughness={0.85} />
      </mesh>
      {/* Drifting Chimney Smoke Puffs */}
      <mesh ref={puff1} position={[0.42, 2.05, -0.22]}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <meshStandardMaterial color="#F3DDE1" transparent opacity={0.48} roughness={1} />
      </mesh>
      <mesh ref={puff2} position={[0.42, 2.4, -0.22]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#F3DDE1" transparent opacity={0.32} roughness={1} />
      </mesh>

      {/* Door with Burgundy Archway & Gold Wreath */}
      <mesh position={[0, 0.42, 0.63]}>
        <boxGeometry args={[0.34, 0.58, 0.04]} />
        <meshStandardMaterial color="#A51F38" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.52, 0.66]}>
        <torusGeometry args={[0.075, 0.022, 6, 12]} />
        <meshStandardMaterial color="#82977B" roughness={0.75} />
      </mesh>

      {/* Warm Glowing Paned Windows */}
      {[
        [-0.46, 0.64, 0.63],
        [0.46, 0.64, 0.63],
      ].map((wp, idx) => (
        <group key={idx} position={wp as [number, number, number]}>
          <mesh>
            <boxGeometry args={[0.32, 0.34, 0.03]} />
            <meshStandardMaterial
              color="#FFF8F0"
              emissive="#D4B16A"
              emissiveIntensity={2.1}
            />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.34, 0.03, 0.02]} />
            <meshStandardMaterial color="#651D32" />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.03, 0.36, 0.02]} />
            <meshStandardMaterial color="#651D32" />
          </mesh>
        </group>
      ))}
      {/* Side Glowing Window */}
      <mesh position={[0.79, 0.64, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.34, 0.34, 0.03]} />
        <meshStandardMaterial
          color="#FFF8F0"
          emissive="#D4B16A"
          emissiveIntensity={1.9}
        />
      </mesh>
    </group>
  );
};

/**
 * Vintage glowing village lamppost.
 */
const LampPost3D: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <cylinderGeometry args={[0.032, 0.048, 0.9, 8]} />
      <meshStandardMaterial color="#3c1b26" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.96, 0]}>
      <sphereGeometry args={[0.095, 10, 10]} />
      <meshStandardMaterial
        color="#FFF8F0"
        emissive="#D4B16A"
        emissiveIntensity={2.8}
      />
    </mesh>
    <pointLight position={[0, 0.98, 0]} color="#ffd89a" intensity={1.1} distance={4.5} />
  </group>
);

const VillageWorld: React.FC<{ reducedMotion?: boolean }> = ({ reducedMotion = false }) => {
  const pathPoints = useMemo(
    () => [
      new THREE.Vector3(-0.3, 0.03, 3.2),
      new THREE.Vector3(0.0, 0.03, 1.5),
      new THREE.Vector3(0.25, 0.03, 0.2),
      new THREE.Vector3(-0.2, 0.03, -1.2),
    ],
    []
  );

  return (
    <>
      <color attach="background" args={['#2b0d17']} />
      <fog attach="fog" args={['#381220', 8.5, 22]} />

      {/* Cinematic Christmas-Night Lighting */}
      <ambientLight intensity={0.45} color="#f3dde1" />
      <hemisphereLight args={['#D99AA8', '#381220', 0.65]} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={1.35}
        color="#FFF8F0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[0, 2.2, 0]} color="#D4B16A" intensity={2.2} distance={8} />

      {/* Starry Winter Sky */}
      <Stars radius={28} depth={20} count={900} factor={2.6} saturation={0.2} fade speed={reducedMotion ? 0 : 0.4} />

      {/* Glowing Crescent/Full Harvest Moon */}
      <mesh position={[-5.4, 5.2, -9.5]}>
        <sphereGeometry args={[1.1, 24, 24]} />
        <meshStandardMaterial
          color="#FFF8F0"
          emissive="#f5e1be"
          emissiveIntensity={1.25}
          roughness={0.6}
        />
      </mesh>

      {/* Undulating Snowy Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[16, 48]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.94} />
      </mesh>
      {/* Distant Snow Hills */}
      <mesh position={[-4.5, -0.4, -5.2]} scale={[3.4, 1.1, 2.4]}>
        <sphereGeometry args={[1.8, 24, 16]} />
        <meshStandardMaterial color="#F3DDE1" roughness={0.96} />
      </mesh>
      <mesh position={[4.8, -0.5, -5.6]} scale={[3.6, 1.25, 2.5]}>
        <sphereGeometry args={[1.9, 24, 16]} />
        <meshStandardMaterial color="#edd3d9" roughness={0.96} />
      </mesh>

      {/* Warm Cobblestone Village Path */}
      {pathPoints.map((pt, i) => (
        <mesh key={i} position={[pt.x, pt.y, pt.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.52 - i * 0.05, 16]} />
          <meshStandardMaterial color="#d4b16a" roughness={0.85} transparent opacity={0.42} />
        </mesh>
      ))}

      {/* Storybook Cottages */}
      <Cottage3D position={[-2.4, 0, -0.9]} rotationY={0.42} scale={0.95} reducedMotion={reducedMotion} />
      <Cottage3D
        position={[2.35, 0, -1.1]}
        rotationY={-0.48}
        scale={0.9}
        wallColor="#F3DDE1"
        roofColor="#A51F38"
        reducedMotion={reducedMotion}
      />
      <Cottage3D
        position={[0.1, 0, -3.4]}
        rotationY={0.05}
        scale={1.08}
        wallColor="#FFF8F0"
        roofColor="#651D32"
        reducedMotion={reducedMotion}
      />

      {/* Central Decorated Village Christmas Tree */}
      <PineTree3D position={[0, 0, 0.35]} scale={1.15} withLights />

      {/* Surrounding Snow-Dusted Pine Forest */}
      <PineTree3D position={[-3.8, 0, 0.8]} scale={0.95} />
      <PineTree3D position={[-4.2, 0, -2.2]} scale={1.2} />
      <PineTree3D position={[3.9, 0, 0.7]} scale={0.92} />
      <PineTree3D position={[4.1, 0, -2.5]} scale={1.15} />
      <PineTree3D position={[-1.9, 0, -3.6]} scale={1.1} />
      <PineTree3D position={[2.2, 0, -3.8]} scale={1.05} />
      <PineTree3D position={[-1.2, 0, 1.9]} scale={0.62} />
      <PineTree3D position={[1.4, 0, 2.0]} scale={0.68} />

      {/* Warm Glowing Lampposts */}
      <LampPost3D position={[-0.95, 0, 1.1]} />
      <LampPost3D position={[1.05, 0, 0.9]} />
      <LampPost3D position={[0.9, 0, -1.5]} />

      {/* Gift Boxes under Central Tree */}
      <mesh position={[-0.45, 0.16, 0.8]} castShadow>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#A51F38" roughness={0.45} />
      </mesh>
      <mesh position={[0.42, 0.13, 0.82]} castShadow>
        <boxGeometry args={[0.24, 0.24, 0.24]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.45} roughness={0.3} />
      </mesh>

      {/* Flying Santa & Reindeer Sleigh */}
      <SantaSleigh3D reducedMotion={reducedMotion} />

      {/* Gentle Snowfall */}
      <SnowParticles3D count={260} reducedMotion={reducedMotion} />

      {/* Gentle Camera Framing */}
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.32}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 2.25}
        target={[0, 1.0, -0.8]}
      />
    </>
  );
};

interface ChristmasVillage3DProps {
  reducedMotion?: boolean;
  className?: string;
}

export const ChristmasVillage3D: React.FC<ChristmasVillage3DProps> = ({
  reducedMotion = false,
  className = '',
}) => {
  return (
    <div className={`relative w-full h-full overflow-hidden rounded-3xl ${className}`}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0.6, 2.8, 7.6], fov: 42 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <VillageWorld reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
};

export default ChristmasVillage3D;
