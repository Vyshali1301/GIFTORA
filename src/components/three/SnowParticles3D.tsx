import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SnowParticles3DProps {
  count?: number;
  spreadX?: number;
  spreadY?: number;
  spreadZ?: number;
  speed?: number;
  size?: number;
  active?: boolean;
  sphereRadius?: number;
  swirlBoostRef?: React.MutableRefObject<number>;
  reducedMotion?: boolean;
  color?: string;
}

export const SnowParticles3D: React.FC<SnowParticles3DProps> = ({
  count = 260,
  spreadX = 18,
  spreadY = 10,
  spreadZ = 14,
  speed = 0.65,
  size = 0.085,
  active = true,
  sphereRadius,
  swirlBoostRef,
  reducedMotion = false,
  color = '#FFF8F0',
}) => {
  const pointsRef = useRef<THREE.Points>(null);

  const { initialPositions, phases, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const sp = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution for clean hydration
      const r1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const r2 = Math.sin(i * 93.9898 + 12.456) * 24634.6345;
      const r3 = Math.sin(i * 45.164 + 63.726) * 19283.4712;
      const u1 = r1 - Math.floor(r1);
      const u2 = r2 - Math.floor(r2);
      const u3 = r3 - Math.floor(r3);

      if (sphereRadius) {
        const radius = sphereRadius * 0.88 * Math.cbrt(u1);
        const theta = u2 * Math.PI * 2;
        const phi = Math.acos(2 * u3 - 1);
        pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = Math.max(-sphereRadius * 0.42, radius * Math.cos(phi));
        pos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      } else {
        pos[i * 3] = (u1 - 0.5) * spreadX;
        pos[i * 3 + 1] = u2 * spreadY - 1;
        pos[i * 3 + 2] = (u3 - 0.5) * spreadZ;
      }
      ph[i] = u1 * Math.PI * 2;
      sp[i] = 0.6 + u2 * 0.8;
    }

    return { initialPositions: pos, phases: ph, speeds: sp };
  }, [count, spreadX, spreadY, spreadZ, sphereRadius]);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(initialPositions.slice(), 3));
    return geom;
  }, [initialPositions]);

  useFrame((state, delta) => {
    if (!active || reducedMotion || !pointsRef.current) return;
    const clampedDelta = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;

    let boost = 0;
    if (swirlBoostRef && swirlBoostRef.current > 0.001) {
      boost = swirlBoostRef.current;
      swirlBoostRef.current = Math.max(0, swirlBoostRef.current - clampedDelta * 0.65);
    }

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const ph = phases[i];
      const sp = speeds[i];

      if (sphereRadius) {
        const angle = clampedDelta * (0.2 + boost * 2.8) * sp;
        const x = arr[idx];
        const z = arr[idx + 2];
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        arr[idx] = x * cos - z * sin;
        arr[idx + 2] = x * sin + z * cos;
        arr[idx + 1] -= clampedDelta * (speed * 0.35 * sp - boost * 0.9 * Math.sin(t * 2 + ph));

        const rSq = arr[idx] * arr[idx] + arr[idx + 1] * arr[idx + 1] + arr[idx + 2] * arr[idx + 2];
        const maxR = sphereRadius * 0.9;
        if (arr[idx + 1] < -sphereRadius * 0.42 || rSq > maxR * maxR) {
          const theta = ph + t * 0.7;
          const rad = (0.15 + ((i * 17) % 100) / 130) * sphereRadius * 0.75;
          arr[idx] = Math.cos(theta) * rad;
          arr[idx + 1] = sphereRadius * (0.45 + ((i * 23) % 30) / 100);
          arr[idx + 2] = Math.sin(theta) * rad;
        }
      } else {
        arr[idx + 1] -= clampedDelta * speed * sp;
        arr[idx] += Math.sin(t * 0.7 + ph) * clampedDelta * 0.28;
        arr[idx + 2] += Math.cos(t * 0.5 + ph) * clampedDelta * 0.14;

        if (arr[idx + 1] < -1.5) {
          arr[idx + 1] = spreadY - 1;
          arr[idx] = initialPositions[idx];
          arr[idx + 2] = initialPositions[idx + 2];
        }
      }
    }

    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} visible={active}>
      <pointsMaterial
        color={color}
        size={size}
        transparent
        opacity={0.88}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};
