import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Charming stylized Santa figure in GIFTORA's Cherry Christmas palette.
 * Reusable in both the Snow Globe and Santa's flying sleigh.
 */
export const SantaFigure: React.FC<{
  position?: [number, number, number];
  scale?: number;
  rotationY?: number;
  seated?: boolean;
}> = ({ position = [0, 0, 0], scale = 1, rotationY = 0, seated = false }) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Boots / Legs (hidden when seated deep in sleigh) */}
      {!seated && (
        <>
          <mesh position={[-0.1, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, 0.24, 10]} />
            <meshStandardMaterial color="#2D141C" roughness={0.6} />
          </mesh>
          <mesh position={[0.1, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, 0.24, 10]} />
            <meshStandardMaterial color="#2D141C" roughness={0.6} />
          </mesh>
        </>
      )}

      {/* Cherry-red Coat Body */}
      <mesh position={[0, seated ? 0.28 : 0.42, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.22, 8, 14]} />
        <meshStandardMaterial color="#A51F38" roughness={0.55} />
      </mesh>

      {/* Ivory Fur Coat Trim */}
      <mesh position={[0, seated ? 0.16 : 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.205, 0.045, 8, 18]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.85} />
      </mesh>

      {/* Belt & Champagne Gold Buckle */}
      <mesh position={[0, seated ? 0.28 : 0.41, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.202, 0.03, 8, 18]} />
        <meshStandardMaterial color="#2D141C" roughness={0.45} />
      </mesh>
      <mesh position={[0, seated ? 0.28 : 0.41, 0.215]}>
        <boxGeometry args={[0.1, 0.085, 0.035]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.75} roughness={0.25} />
      </mesh>

      {/* Arms with ivory cuffs */}
      <mesh position={[-0.24, seated ? 0.34 : 0.48, 0.04]} rotation={[0.2, 0, 0.55]} castShadow>
        <capsuleGeometry args={[0.062, 0.16, 6, 10]} />
        <meshStandardMaterial color="#A51F38" roughness={0.55} />
      </mesh>
      <mesh position={[0.24, seated ? 0.38 : 0.54, 0.05]} rotation={[-0.3, 0, -0.85]} castShadow>
        <capsuleGeometry args={[0.062, 0.16, 6, 10]} />
        <meshStandardMaterial color="#A51F38" roughness={0.55} />
      </mesh>
      {/* Mittens */}
      <mesh position={[-0.31, seated ? 0.26 : 0.39, 0.09]}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.85} />
      </mesh>
      <mesh position={[0.33, seated ? 0.47 : 0.63, 0.12]}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.85} />
      </mesh>

      {/* Warm Head */}
      <mesh position={[0, seated ? 0.63 : 0.76, 0]} castShadow>
        <sphereGeometry args={[0.16, 16, 14]} />
        <meshStandardMaterial color="#F3D2C1" roughness={0.7} />
      </mesh>

      {/* Rosy Cheeks & Eyes */}
      <mesh position={[-0.06, seated ? 0.62 : 0.75, 0.14]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshStandardMaterial color="#D99AA8" roughness={0.6} />
      </mesh>
      <mesh position={[0.06, seated ? 0.62 : 0.75, 0.14]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshStandardMaterial color="#D99AA8" roughness={0.6} />
      </mesh>
      <mesh position={[-0.05, seated ? 0.665 : 0.795, 0.135]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshStandardMaterial color="#2D141C" />
      </mesh>
      <mesh position={[0.05, seated ? 0.665 : 0.795, 0.135]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshStandardMaterial color="#2D141C" />
      </mesh>

      {/* Fluffy Ivory Beard */}
      <mesh position={[0, seated ? 0.54 : 0.67, 0.095]}>
        <sphereGeometry args={[0.135, 14, 12]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.92} />
      </mesh>
      <mesh position={[0, seated ? 0.59 : 0.72, 0.15]} scale={[1.35, 0.55, 0.6]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.92} />
      </mesh>

      {/* Santa Hat */}
      <mesh position={[0, seated ? 0.74 : 0.87, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.04, 8, 16]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.9} />
      </mesh>
      <mesh position={[0, seated ? 0.89 : 1.02, -0.04]} rotation={[-0.28, 0, 0]} castShadow>
        <coneGeometry args={[0.145, 0.34, 14]} />
        <meshStandardMaterial color="#A51F38" roughness={0.55} />
      </mesh>
      <mesh position={[0, seated ? 1.03 : 1.16, -0.13]}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.92} />
      </mesh>
    </group>
  );
};

/**
 * Stylized Reindeer pulling the sleigh.
 */
const ReindeerFigure: React.FC<{ position: [number, number, number]; offset?: number; reducedMotion?: boolean }> = ({
  position,
  offset = 0,
  reducedMotion = false,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = position[1] + Math.sin(t * 2.4 + offset) * 0.08;
    ref.current.rotation.z = Math.sin(t * 2.4 + offset) * 0.06;
  });

  return (
    <group ref={ref} position={position}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.14, 0.36, 6, 12]} />
        <meshStandardMaterial color="#8B5E3C" roughness={0.75} />
      </mesh>
      {/* Neck & Head */}
      <mesh position={[0.26, 0.2, 0]} rotation={[0, 0, -0.45]}>
        <capsuleGeometry args={[0.075, 0.22, 6, 10]} />
        <meshStandardMaterial color="#8B5E3C" roughness={0.75} />
      </mesh>
      <mesh position={[0.36, 0.3, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#9C6B46" roughness={0.72} />
      </mesh>
      {/* Glowing nose on lead reindeer */}
      {offset === 0 && (
        <mesh position={[0.46, 0.29, 0]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial
            color="#A51F38"
            emissive="#ff4d6d"
            emissiveIntensity={2.2}
          />
        </mesh>
      )}
      {/* Antlers */}
      <mesh position={[0.33, 0.44, -0.055]} rotation={[0.35, 0, 0.2]}>
        <cylinderGeometry args={[0.012, 0.018, 0.22, 6]} />
        <meshStandardMaterial color="#D4B16A" roughness={0.5} />
      </mesh>
      <mesh position={[0.33, 0.44, 0.055]} rotation={[-0.35, 0, 0.2]}>
        <cylinderGeometry args={[0.012, 0.018, 0.22, 6]} />
        <meshStandardMaterial color="#D4B16A" roughness={0.5} />
      </mesh>
      {/* Legs */}
      {[
        [-0.16, -0.2, 0.08],
        [-0.16, -0.2, -0.08],
        [0.16, -0.2, 0.08],
        [0.16, -0.2, -0.08],
      ].map((lp, idx) => (
        <mesh key={idx} position={lp as [number, number, number]} rotation={[0, 0, idx >= 2 ? 0.35 : -0.35]}>
          <cylinderGeometry args={[0.025, 0.02, 0.24, 6]} />
          <meshStandardMaterial color="#6B4428" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

interface SantaSleigh3DProps {
  reducedMotion?: boolean;
}

export const SantaSleigh3D: React.FC<SantaSleigh3DProps> = ({ reducedMotion = false }) => {
  const sleighRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!sleighRef.current) return;
    if (reducedMotion) {
      sleighRef.current.position.set(0.3, 3.3, -1.6);
      sleighRef.current.rotation.set(0, -0.2, 0.04);
      return;
    }

    const t = state.clock.elapsedTime * 0.24;
    // Gentle elliptical flight arc across the winter village sky
    const x = Math.sin(t) * 5.2;
    const z = -2.2 + Math.cos(t) * 2.2;
    const y = 3.15 + Math.sin(t * 2) * 0.35;

    const dx = Math.cos(t) * 5.2;
    const dz = -Math.sin(t) * 2.2;
    const yaw = Math.atan2(-dz, dx);

    sleighRef.current.position.set(x, y, z);
    sleighRef.current.rotation.set(0, yaw, Math.cos(t * 2) * 0.06);
  });

  return (
    <group ref={sleighRef} position={[0.3, 3.3, -1.6]} scale={0.58}>
      {/* Sleigh Runners */}
      {[-0.45, 0.45].map((zOff, i) => (
        <group key={i} position={[0, -0.32, zOff]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.032, 1.8, 8]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.92, 0.14, 0]} rotation={[0, 0, 0.7]}>
            <torusGeometry args={[0.16, 0.03, 8, 12, Math.PI]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Sleigh Struts */}
      {[
        [-0.45, -0.16, 0.45],
        [0.45, -0.16, 0.45],
        [-0.45, -0.16, -0.45],
        [0.45, -0.16, -0.45],
      ].map((p, idx) => (
        <mesh key={idx} position={p as [number, number, number]}>
          <cylinderGeometry args={[0.025, 0.025, 0.3, 8]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Sleigh Body (Cherry Red & Burgundy Trim) */}
      <mesh position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[1.55, 0.38, 0.92]} />
        <meshStandardMaterial color="#A51F38" roughness={0.42} metalness={0.12} />
      </mesh>
      {/* Backrest */}
      <mesh position={[-0.72, 0.42, 0]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.18, 0.56, 0.94]} />
        <meshStandardMaterial color="#651D32" roughness={0.45} />
      </mesh>
      {/* Gold Top Rail */}
      <mesh position={[0, 0.28, 0.47]}>
        <boxGeometry args={[1.58, 0.055, 0.055]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.28, -0.47]}>
        <boxGeometry args={[1.58, 0.055, 0.055]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Gift Sack & Presents behind Santa */}
      <mesh position={[-0.42, 0.48, 0.14]} scale={[0.9, 1.05, 0.9]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#651D32" roughness={0.78} />
      </mesh>
      <mesh position={[-0.36, 0.44, -0.2]}>
        <boxGeometry args={[0.28, 0.28, 0.28]} />
        <meshStandardMaterial color="#D4B16A" roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[-0.18, 0.52, -0.05]}>
        <boxGeometry args={[0.2, 0.22, 0.2]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.5} />
      </mesh>

      {/* Santa seated & facing forward (+X) */}
      <SantaFigure position={[0.28, 0.18, 0]} scale={0.78} rotationY={Math.PI / 2} seated />

      {/* Warm Sleigh Lantern */}
      <mesh position={[0.84, 0.3, 0]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial
          color="#FFF8F0"
          emissive="#D4B16A"
          emissiveIntensity={2.5}
        />
      </mesh>
      <pointLight position={[0.9, 0.3, 0]} color="#ffdca0" intensity={1.8} distance={5} />

      {/* Golden Harness Reins */}
      <mesh position={[1.45, 0.18, 0.2]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
        <cylinderGeometry args={[0.012, 0.012, 1.4, 6]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[1.45, 0.18, -0.2]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
        <cylinderGeometry args={[0.012, 0.012, 1.4, 6]} />
        <meshStandardMaterial color="#D4B16A" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Reindeer Team */}
      <ReindeerFigure position={[2.25, 0.02, 0.24]} offset={0} reducedMotion={reducedMotion} />
      <ReindeerFigure position={[2.25, 0.02, -0.24]} offset={1.4} reducedMotion={reducedMotion} />
    </group>
  );
};
