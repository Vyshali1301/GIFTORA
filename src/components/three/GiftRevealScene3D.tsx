import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

interface GiftBoxWorldProps {
  opening: boolean;
  reducedMotion: boolean;
}

const GiftBoxWorld: React.FC<GiftBoxWorldProps> = ({ opening, reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const progressRef = useRef(0);

  const burstData = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const angle = (i / 24) * Math.PI * 2;
      const radius = 0.25 + (i % 4) * 0.14;
      return {
        angle,
        radius,
        speed: 1.1 + (i % 5) * 0.28,
        scale: 0.045 + (i % 3) * 0.015,
      };
    });
  }, []);

  const burstGroupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (opening) {
      progressRef.current = Math.min(1, progressRef.current + dt * 1.1);
    } else {
      progressRef.current = Math.max(0, progressRef.current - dt * 2.0);
    }
    const p = progressRef.current;

    if (groupRef.current && !reducedMotion) {
      if (opening && p < 0.35) {
        // Suspenseful anticipation wiggle before the lid pops
        groupRef.current.rotation.z = Math.sin(t * 40) * 0.07;
        groupRef.current.rotation.x = Math.cos(t * 32) * 0.04;
      } else {
        groupRef.current.rotation.y = Math.sin(t * 0.7) * 0.22;
        groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 0.12);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.12);
      }
    }

    if (lidRef.current) {
      const lidPhase = Math.max(0, (p - 0.25) / 0.75);
      const ease = 1 - Math.pow(1 - lidPhase, 3);
      lidRef.current.position.y = 0.72 + ease * 1.25;
      lidRef.current.position.x = -ease * 0.48;
      lidRef.current.rotation.z = ease * 0.65;
    }

    if (glowRef.current) {
      const glowPhase = Math.max(0, (p - 0.2) / 0.8);
      glowRef.current.scale.set(0.8 + glowPhase * 0.9, 0.1 + glowPhase * 2.2, 0.8 + glowPhase * 0.9);
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = glowPhase * 0.42;
    }

    if (lightRef.current) {
      lightRef.current.intensity = 0.6 + p * 5.2;
    }

    if (burstGroupRef.current) {
      const burstPhase = Math.max(0, (p - 0.28) / 0.72);
      burstGroupRef.current.visible = burstPhase > 0.01;
      burstGroupRef.current.children.forEach((child, idx) => {
        const d = burstData[idx];
        if (!d) return;
        const r = d.radius + burstPhase * 1.45;
        child.position.set(
          Math.cos(d.angle) * r,
          0.6 + burstPhase * d.speed * 1.65,
          Math.sin(d.angle) * r
        );
        child.scale.setScalar(d.scale * (1 - burstPhase * 0.45) * 18);
      });
    }
  });

  return (
    <>
      <color attach="background" args={['#461222']} />
      <ambientLight intensity={0.65} color="#FFF8F0" />
      <directionalLight position={[4, 6, 5]} intensity={1.5} color="#FFF8F0" castShadow />
      <pointLight ref={lightRef} position={[0, 1.0, 0]} color="#ffd89a" intensity={0.6} distance={7} />
      <pointLight position={[-3, 1.5, 3]} color="#D99AA8" intensity={1.1} distance={8} />

      <Sparkles
        count={48}
        scale={4.5}
        size={2.8}
        speed={reducedMotion ? 0 : 0.45}
        color="#D4B16A"
      />

      {/* Soft velvet pedestal */}
      <mesh position={[0, -0.78, 0]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.8, 0.22, 48]} />
        <meshStandardMaterial color="#380d1a" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.64, 0.035, 12, 48]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.22} />
      </mesh>

      <group ref={groupRef} position={[0, -0.05, 0]}>
        {/* Gift Box Base */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.38, 1.24, 1.38]} />
          <meshStandardMaterial color="#A51F38" roughness={0.42} metalness={0.08} />
        </mesh>

        {/* Champagne Gold Satin Ribbons on Base */}
        <mesh>
          <boxGeometry args={[1.41, 1.25, 0.22]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.78} roughness={0.24} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.22, 1.25, 1.41]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.78} roughness={0.24} />
        </mesh>

        {/* Golden Glow Beam Erupting from Inside */}
        <mesh ref={glowRef} position={[0, 0.8, 0]}>
          <coneGeometry args={[0.72, 1.5, 24, 1, true]} />
          <meshBasicMaterial
            color="#ffdca0"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Animated Lid + Sculpted Bow */}
        <group ref={lidRef} position={[0, 0.72, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.5, 0.3, 1.5]} />
            <meshStandardMaterial color="#87192e" roughness={0.38} metalness={0.12} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.53, 0.32, 0.24]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.8} roughness={0.22} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.24, 0.32, 1.53]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.8} roughness={0.22} />
          </mesh>

          {/* Ribbon Bow Loops */}
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((rot, idx) => (
            <mesh key={idx} position={[0, 0.24, 0]} rotation={[0.45, rot, 0]}>
              <torusGeometry args={[0.22, 0.05, 10, 20]} />
              <meshStandardMaterial color="#D4B16A" metalness={0.82} roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color="#FFF8F0" emissive="#D4B16A" emissiveIntensity={0.8} />
          </mesh>
        </group>

        {/* Rising Gold Sparkle Burst */}
        <group ref={burstGroupRef} visible={false}>
          {burstData.map((_, idx) => (
            <mesh key={idx}>
              <octahedronGeometry args={[0.06, 0]} />
              <meshStandardMaterial
                color="#FFF8F0"
                emissive="#D4B16A"
                emissiveIntensity={2.8}
              />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
};

interface GiftRevealScene3DProps {
  opening: boolean;
  reducedMotion?: boolean;
}

export const GiftRevealScene3D: React.FC<GiftRevealScene3DProps> = ({
  opening,
  reducedMotion = false,
}) => {
  return (
    <div className="mx-auto h-56 w-full max-w-sm sm:h-64 overflow-hidden rounded-2xl border border-[#D4B16A]/50 shadow-[0_0_40px_-8px_rgba(212,177,106,0.35)]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [2.2, 2.0, 4.1], fov: 38 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <GiftBoxWorld opening={opening} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
};

export default GiftRevealScene3D;
