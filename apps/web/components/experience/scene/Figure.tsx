"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CylinderGeometry, DoubleSide, type BufferAttribute, type Group } from "three";
import { Chrome, DarkMetal, Glow } from "./materials";

const SIDES = [-1, 1] as const;

function Limbs({ side }: { side: -1 | 1 }) {
  return (
    <group>
      <mesh position={[side * 0.45, 1.25, 0]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <Chrome />
      </mesh>
      <mesh position={[side * 0.58, 0.85, 0.02]} rotation={[0, 0, side * 0.25]}>
        <capsuleGeometry args={[0.09, 0.6, 6, 12]} />
        <Chrome />
      </mesh>
      <mesh position={[side * 0.7, 0.45, 0.06]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <Glow color="#ffb86b" />
      </mesh>
      <mesh position={[side * 0.16, 0.15, 0]} rotation={[0.05, 0, side * 0.05]}>
        <capsuleGeometry args={[0.12, 0.7, 6, 12]} />
        <Chrome />
      </mesh>
      <mesh position={[side * 0.18, -0.55, 0.05]}>
        <capsuleGeometry args={[0.1, 0.55, 6, 12]} />
        <DarkMetal />
      </mesh>
    </group>
  );
}

function Torso() {
  return (
    <>
      <mesh position={[0, 1.55, 0]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <Chrome />
      </mesh>
      <mesh position={[0, 1.57, 0.12]}>
        <boxGeometry args={[0.26, 0.06, 0.12]} />
        <Glow />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <capsuleGeometry args={[0.28, 0.6, 8, 16]} />
        <Chrome />
      </mesh>
      <mesh position={[0, 1.18, 0.2]}>
        <boxGeometry args={[0.36, 0.12, 0.1]} />
        <DarkMetal />
      </mesh>
    </>
  );
}

/** Cloth-like ripple: lower vertices sway more than upper ones. */
function waveCape(position: BufferAttribute, rest: Float32Array, time: number) {
  for (let i = 0; i < position.count; i++) {
    const x = rest[i * 3] ?? 0;
    const y = rest[i * 3 + 1] ?? 0;
    const z = rest[i * 3 + 2] ?? 0;
    const weight = (1.05 - y) / 2.1;
    const stretch = 1 + Math.sin(time * 2 + y * 3 + Math.atan2(z, x) * 3) * 0.06 * weight;
    position.setX(i, x * stretch);
    position.setZ(i, z * stretch - weight * 0.12);
  }
  position.needsUpdate = true;
}

function Cape() {
  const geometry = useMemo(
    () => new CylinderGeometry(0.3, 0.62, 2.1, 32, 20, true, Math.PI * 0.15, Math.PI * 1.7),
    [],
  );
  const rest = useMemo(() => Float32Array.from(geometry.getAttribute("position").array), [geometry]);
  useFrame(({ clock }) =>
    waveCape(geometry.getAttribute("position") as BufferAttribute, rest, clock.elapsedTime),
  );
  return (
    <mesh geometry={geometry} position={[0, 0.05, 0]}>
      <meshStandardMaterial color="#b9c0bf" side={DoubleSide} roughness={0.7} metalness={0.2} />
    </mesh>
  );
}

export function Figure() {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.position.y = 2.1 + Math.sin(t * 1.2) * 0.08;
    group.current.rotation.y = Math.sin(t * 0.3) * 0.08;
  });
  return (
    <group ref={group} position={[0, 2.1, 0]}>
      <Torso />
      {SIDES.map((side) => (
        <Limbs key={side} side={side} />
      ))}
      <Cape />
    </group>
  );
}
