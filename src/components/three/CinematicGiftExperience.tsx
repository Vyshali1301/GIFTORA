import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Cottage3D, PineTree3D } from './ChristmasVillage3D';
import { SantaSleigh3D } from './SantaSleigh3D';
import { SnowParticles3D } from './SnowParticles3D';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function rangeProgress(p: number, start: number, end: number): number {
  return clamp01((p - start) / (end - start));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface CinematicWorldProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  hovered: boolean;
  pulseRef: React.MutableRefObject<number>;
  manualYawRef: React.MutableRefObject<number>;
}

const CONSTELLATION_NODES: [number, number, number][] = [
  [-2.6, 1.5, -1.2],
  [-1.1, 2.25, -1.8],
  [0.7, 1.85, -1.5],
  [2.3, 1.35, -1.1],
  [1.7, 0.05, -0.7],
  [-0.2, -0.35, -1.3],
  [-2.0, 0.15, -0.8],
  [0.0, 0.95, -2.1],
];

const CONSTELLATION_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 0],
  [1, 7],
  [2, 7],
  [5, 7],
];

const CinematicWorld: React.FC<CinematicWorldProps> = ({
  scrollProgressRef,
  reducedMotion,
  hovered,
  pulseRef,
  manualYawRef,
}) => {
  const { camera, pointer } = useThree();
  const smoothedProgress = useRef(scrollProgressRef.current);

  const giftRootRef = useRef<THREE.Group>(null);
  const lidGroupRef = useRef<THREE.Group>(null);
  const ribbonXRef = useRef<THREE.Mesh>(null);
  const ribbonZRef = useRef<THREE.Mesh>(null);
  const lightBeamRef = useRef<THREE.Mesh>(null);
  const coreGlowRef = useRef<THREE.Mesh>(null);
  const innerLightRef = useRef<THREE.PointLight>(null);
  const constellationRef = useRef<THREE.Group>(null);
  const villageRef = useRef<THREE.Group>(null);
  const orbitRingsRef = useRef<THREE.Group>(null);
  const starBurstRef = useRef<THREE.Group>(null);

  const starBurstData = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 28);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        dir: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi) * 0.72 + 0.25,
          Math.sin(phi) * Math.sin(theta)
        ),
        scale: 0.045 + (i % 4) * 0.015,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Smoothly track raw scroll progress (completely reversible forward & backward)
    const targetP = clamp01(scrollProgressRef.current);
    smoothedProgress.current = reducedMotion
      ? targetP
      : THREE.MathUtils.lerp(smoothedProgress.current, targetP, Math.min(1, dt * 5.2));
    const p = smoothedProgress.current;

    // Decay click bounce pulse
    if (pulseRef.current > 0.001) {
      pulseRef.current = Math.max(0, pulseRef.current - dt * 1.9);
    }
    const pulseScale = 1 + Math.sin(pulseRef.current * Math.PI) * 0.14;

    // Scene phase weights
    const enterGift = easeInOutCubic(rangeProgress(p, 0.12, 0.34));
    const transformOpen = easeInOutCubic(rangeProgress(p, 0.38, 0.62));
    const universePhase = easeInOutCubic(rangeProgress(p, 0.60, 0.80));
    const invitationReturn = easeInOutCubic(rangeProgress(p, 0.80, 0.96));

    // Effective "openness" peaks during Scene 3 (Transformation) and closes smoothly for Scene 5
    const openAmount = transformOpen * (1 - invitationReturn);
    // Effective "constellation visibility" peaks during Scene 4
    const constellationVis = universePhase * (1 - invitationReturn * 0.65);

    // 1. Camera choreography with subtle mouse parallax
    const parallaxX = reducedMotion ? 0 : pointer.x * 0.42;
    const parallaxY = reducedMotion ? 0 : pointer.y * 0.24;

    const camZ =
      THREE.MathUtils.lerp(9.6, 5.2, enterGift) +
      openAmount * 0.45 +
      constellationVis * 1.5 -
      invitationReturn * 1.3;
    const camY =
      THREE.MathUtils.lerp(2.55, 1.65, enterGift) +
      openAmount * 0.35 +
      constellationVis * 0.65 -
      invitationReturn * 0.25;
    const camX = THREE.MathUtils.lerp(0.6, 0.0, enterGift) + parallaxX;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camX, Math.min(1, dt * 4));
    camera.position.y = THREE.MathUtils.lerp(
      camera.position.y,
      camY + parallaxY,
      Math.min(1, dt * 4)
    );
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camZ, Math.min(1, dt * 4));
    camera.lookAt(0, 0.72 + constellationVis * 0.35, -0.4);

    // 2. Distant Village subtle drift
    if (villageRef.current) {
      villageRef.current.position.y = -1.1 - constellationVis * 1.6 + invitationReturn * 0.9;
      villageRef.current.scale.setScalar(1 - constellationVis * 0.14);
    }

    // 3. Central Magical Gift Box
    if (giftRootRef.current) {
      const hoverBoost = hovered ? 1.05 : 1.0;
      const baseScale = THREE.MathUtils.lerp(0.45, 1.02, enterGift) * (1 - constellationVis * 0.28);
      const finalScale = Math.max(0.28, baseScale) * hoverBoost * pulseScale;

      giftRootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(giftRootRef.current.scale.x, finalScale, Math.min(1, dt * 7))
      );

      const floatY = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.08;
      giftRootRef.current.position.y =
        THREE.MathUtils.lerp(-0.65, 0.68, enterGift) +
        floatY -
        constellationVis * 0.35;

      const targetYaw =
        manualYawRef.current +
        p * Math.PI * 2.1 +
        (reducedMotion ? 0.35 : Math.sin(t * 0.35) * 0.18);
      const targetTilt = openAmount * 0.12 + (hovered ? -0.06 : 0);

      giftRootRef.current.rotation.y = THREE.MathUtils.lerp(
        giftRootRef.current.rotation.y,
        targetYaw,
        Math.min(1, dt * 6)
      );
      giftRootRef.current.rotation.x = THREE.MathUtils.lerp(
        giftRootRef.current.rotation.x,
        targetTilt,
        Math.min(1, dt * 5)
      );
    }

    // 4. Gift Lid lifting & tilting open during Transformation
    if (lidGroupRef.current) {
      lidGroupRef.current.position.y = 0.72 + openAmount * 1.42;
      lidGroupRef.current.position.x = -openAmount * 0.42;
      lidGroupRef.current.rotation.z = openAmount * 0.62;
      lidGroupRef.current.rotation.y = openAmount * 0.55;
    }

    // 5. Ribbon strips separating cleanly during Transformation
    if (ribbonXRef.current) {
      ribbonXRef.current.position.x = openAmount * 0.58;
      ribbonXRef.current.position.y = -openAmount * 0.18;
      ribbonXRef.current.scale.setScalar(1 + openAmount * 0.14);
    }
    if (ribbonZRef.current) {
      ribbonZRef.current.position.z = -openAmount * 0.58;
      ribbonZRef.current.position.y = -openAmount * 0.18;
      ribbonZRef.current.scale.setScalar(1 + openAmount * 0.14);
    }

    // 6. Golden Light Beam & Core Glow
    if (lightBeamRef.current) {
      lightBeamRef.current.scale.set(
        0.75 + openAmount * 1.15,
        0.05 + openAmount * 2.5,
        0.75 + openAmount * 1.15
      );
      const mat = lightBeamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = openAmount * 0.34;
    }
    if (coreGlowRef.current) {
      coreGlowRef.current.scale.setScalar(0.1 + openAmount * 0.65);
      const mat = coreGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = openAmount * 0.85;
    }
    if (innerLightRef.current) {
      innerLightRef.current.intensity = 0.8 + openAmount * 5.8 + (hovered ? 1.2 : 0);
    }

    // 7. Orbiting Golden Halo Rings (assemble around the transformed gift)
    if (orbitRingsRef.current) {
      const ringScale = 0.2 + openAmount * 1.05 + constellationVis * 0.35;
      orbitRingsRef.current.scale.setScalar(ringScale);
      orbitRingsRef.current.visible = ringScale > 0.24;
      if (!reducedMotion) {
        orbitRingsRef.current.rotation.y = t * 0.45;
        orbitRingsRef.current.rotation.x = Math.sin(t * 0.3) * 0.35;
      }
    }

    // 8. Expanding Sparkle Starburst
    if (starBurstRef.current) {
      const burstAmt = Math.max(openAmount, constellationVis * 0.9);
      starBurstRef.current.visible = burstAmt > 0.04;
      starBurstRef.current.children.forEach((child, i) => {
        const d = starBurstData[i];
        if (!d) return;
        const dist = 0.45 + burstAmt * 2.35;
        child.position.set(
          d.dir.x * dist,
          d.dir.y * dist + 0.55,
          d.dir.z * dist
        );
        child.scale.setScalar(d.scale * (0.6 + burstAmt * 0.9) * 18);
      });
    }

    // 9. Conceptual Secret Santa Constellation (Scene 4)
    if (constellationRef.current) {
      constellationRef.current.visible = constellationVis > 0.04;
      constellationRef.current.scale.setScalar(0.75 + constellationVis * 0.3);
      if (!reducedMotion) {
        constellationRef.current.rotation.y = Math.sin(t * 0.22) * 0.14;
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#240a13']} />
      <fog attach="fog" args={['#310e1a', 9.5, 25]} />

      {/* Cinematic Lighting */}
      <ambientLight intensity={0.45} color="#f3dde1" />
      <hemisphereLight args={['#D99AA8', '#2d0c17', 0.72]} />
      <directionalLight position={[6, 9, 6]} intensity={1.45} color="#FFF8F0" castShadow />
      <directionalLight position={[-6, 4, -3]} intensity={0.65} color="#D4B16A" />

      {/* Starfield & Crescent Moon */}
      <Stars
        radius={30}
        depth={22}
        count={1100}
        factor={2.8}
        saturation={0.22}
        fade
        speed={reducedMotion ? 0 : 0.35}
      />
      <mesh position={[-5.8, 4.9, -11.5]}>
        <sphereGeometry args={[1.15, 24, 24]} />
        <meshStandardMaterial
          color="#FFF8F0"
          emissive="#f5e1be"
          emissiveIntensity={1.25}
          roughness={0.55}
        />
      </mesh>

      {/* Distant Christmas Village & Flying Santa Sleigh */}
      <group ref={villageRef} position={[0, -1.1, -3.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <circleGeometry args={[18, 48]} />
          <meshStandardMaterial color="#f5ece6" roughness={0.95} />
        </mesh>
        <Cottage3D position={[-2.9, 0, -1.4]} rotationY={0.42} scale={0.92} reducedMotion={reducedMotion} />
        <Cottage3D
          position={[2.8, 0, -1.6]}
          rotationY={-0.46}
          scale={0.88}
          wallColor="#F3DDE1"
          roofColor="#A51F38"
          reducedMotion={reducedMotion}
        />
        <Cottage3D
          position={[0, 0, -3.8]}
          rotationY={0.04}
          scale={1.06}
          wallColor="#FFF8F0"
          roofColor="#651D32"
          reducedMotion={reducedMotion}
        />
        <PineTree3D position={[-1.4, 0, -1.9]} scale={0.95} withLights />
        <PineTree3D position={[1.5, 0, -2.0]} scale={0.9} withLights />
        <PineTree3D position={[-4.5, 0, -0.5]} scale={1.15} />
        <PineTree3D position={[4.6, 0, -0.8]} scale={1.12} />
        <PineTree3D position={[-2.2, 0, -3.9]} scale={1.1} />
        <PineTree3D position={[2.2, 0, -4.1]} scale={1.08} />
        <SantaSleigh3D reducedMotion={reducedMotion} />
      </group>

      {/* Central Story Character: The Magical Gift */}
      <group ref={giftRootRef} position={[0, -0.65, 0]} scale={0.45}>
        <pointLight ref={innerLightRef} position={[0, 0.85, 0]} color="#ffd89a" intensity={0.8} distance={8} />

        {/* Gift Box Body */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.4, 1.24, 1.4]} />
          <meshStandardMaterial
            color="#A51F38"
            roughness={0.38}
            metalness={0.12}
            emissive="#651D32"
            emissiveIntensity={hovered ? 0.35 : 0.12}
          />
        </mesh>

        {/* Separating Satin Gold Ribbons */}
        <mesh ref={ribbonXRef}>
          <boxGeometry args={[1.44, 1.26, 0.22]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh ref={ribbonZRef}>
          <boxGeometry args={[0.22, 1.26, 1.44]} />
          <meshStandardMaterial color="#D4B16A" metalness={0.85} roughness={0.22} />
        </mesh>

        {/* Inner Core Glow Orb */}
        <mesh ref={coreGlowRef} position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.42, 20, 20]} />
          <meshBasicMaterial color="#ffe4a8" transparent opacity={0} />
        </mesh>

        {/* Volumetric-Style Golden Light Beam */}
        <mesh ref={lightBeamRef} position={[0, 1.05, 0]}>
          <coneGeometry args={[0.85, 1.85, 24, 1, true]} />
          <meshBasicMaterial
            color="#ffdca0"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Animated Lid + Sculpted Bow */}
        <group ref={lidGroupRef} position={[0, 0.72, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.52, 0.3, 1.52]} />
            <meshStandardMaterial color="#87192e" roughness={0.36} metalness={0.14} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.55, 0.32, 0.24]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.86} roughness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.24, 0.32, 1.55]} />
            <meshStandardMaterial color="#D4B16A" metalness={0.86} roughness={0.2} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((rot, idx) => (
            <mesh key={idx} position={[0, 0.24, 0]} rotation={[0.46, rot, 0]}>
              <torusGeometry args={[0.23, 0.052, 10, 22]} />
              <meshStandardMaterial color="#D4B16A" metalness={0.86} roughness={0.18} />
            </mesh>
          ))}
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.105, 12, 12]} />
            <meshStandardMaterial color="#FFF8F0" emissive="#D4B16A" emissiveIntensity={1.1} />
          </mesh>
        </group>

        {/* Choreographed Orbiting Golden Halo Rings */}
        <group ref={orbitRingsRef} visible={false}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.55, 0.022, 10, 64]} />
            <meshStandardMaterial color="#D4B16A" emissive="#D4B16A" emissiveIntensity={1.2} />
          </mesh>
          <mesh rotation={[Math.PI / 3, Math.PI / 4, 0]}>
            <torusGeometry args={[1.82, 0.016, 10, 64]} />
            <meshStandardMaterial color="#F3DDE1" emissive="#D99AA8" emissiveIntensity={0.8} />
          </mesh>
        </group>

        {/* Rising Golden Starburst Particles */}
        <group ref={starBurstRef} visible={false}>
          {starBurstData.map((_, idx) => (
            <mesh key={idx}>
              <octahedronGeometry args={[0.055, 0]} />
              <meshStandardMaterial
                color="#FFF8F0"
                emissive="#D4B16A"
                emissiveIntensity={2.8}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Scene 4: Conceptual Secret Santa Constellation (No real assignments) */}
      <group ref={constellationRef} visible={false}>
        {CONSTELLATION_NODES.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[idx === 7 ? 0.14 : 0.095, 14, 14]} />
            <meshStandardMaterial
              color="#FFF8F0"
              emissive={idx % 2 === 0 ? '#D4B16A' : '#F3DDE1'}
              emissiveIntensity={2.5}
            />
          </mesh>
        ))}
        {CONSTELLATION_EDGES.map(([a, b], idx) => (
          <Line
            key={idx}
            points={[CONSTELLATION_NODES[a], CONSTELLATION_NODES[b]]}
            color="#D4B16A"
            lineWidth={1.1}
            transparent
            opacity={0.55}
          />
        ))}
      </group>

      {/* Ambient Magical Snow & Golden Dust */}
      <SnowParticles3D count={260} reducedMotion={reducedMotion} speed={0.58} size={0.078} />
      <Sparkles
        count={65}
        scale={[10, 6, 8]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.35}
        color="#D4B16A"
      />
    </>
  );
};

interface CinematicGiftExperienceProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion?: boolean;
}

export const CinematicGiftExperience: React.FC<CinematicGiftExperienceProps> = ({
  scrollProgressRef,
  reducedMotion = false,
}) => {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef(0);
  const manualYawRef = useRef(0);
  const dragStateRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = { active: true, lastX: e.clientX };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    dragStateRef.current.lastX = e.clientX;
    manualYawRef.current += dx * 0.01;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleClick = () => {
    pulseRef.current = 1;
  };

  return (
    <div
      className="h-full w-full cursor-grab active:cursor-grabbing touch-pan-y"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        handlePointerUp();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={handleClick}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0.6, 2.55, 9.6], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <CinematicWorld
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
          hovered={hovered}
          pulseRef={pulseRef}
          manualYawRef={manualYawRef}
        />
      </Canvas>
    </div>
  );
};

export default CinematicGiftExperience;
