import { Glow, Steel } from "./materials";

const RUNWAY_LINES = Array.from({ length: 9 }, (_, i) => 1.5 + i * 1.2);
const SIDES = [-1, 1] as const;

function Runway() {
  return (
    <>
      <mesh position={[0, 0.04, 6]}>
        <boxGeometry args={[6, 0.08, 12]} />
        <meshStandardMaterial color="#151616" roughness={0.6} metalness={0.4} />
      </mesh>
      {RUNWAY_LINES.map((z) => (
        <mesh key={z} position={[0, 0.09, z]}>
          <boxGeometry args={[5.6, 0.02, 0.05]} />
          <meshStandardMaterial color="#3a3d3d" />
        </mesh>
      ))}
      {SIDES.map((side) => (
        <mesh key={side} position={[side * 3.05, 0.09, 6]}>
          <boxGeometry args={[0.06, 0.04, 12]} />
          <Glow color="#9aa3a1" />
        </mesh>
      ))}
    </>
  );
}

function BackWall() {
  return (
    <>
      <mesh position={[0, 4, -9]}>
        <boxGeometry args={[30, 8, 0.4]} />
        <meshStandardMaterial color="#0c0d0d" />
      </mesh>
      {[-4.5, -1.5, 1.5, 4.5].map((x) => (
        <mesh key={x} position={[x, 3, -8.7]}>
          <boxGeometry args={[1.6, 6, 0.3]} />
          <meshStandardMaterial color="#1c1e1e" roughness={0.5} metalness={0.5} />
        </mesh>
      ))}
      {[-3, 0, 3].map((x) => (
        <mesh key={x} position={[x, 5.6, -8.5]}>
          <boxGeometry args={[0.12, 0.6, 0.05]} />
          <Glow />
        </mesh>
      ))}
    </>
  );
}

function Lamp({ y, width, height, color }: { y: number; width: number; height: number; color: string }) {
  return (
    <>
      <mesh position={[0, y, 0]}>
        <boxGeometry args={[width + 0.15, height + 0.12, 0.2]} />
        <meshStandardMaterial color="#222" metalness={0.6} />
      </mesh>
      <mesh position={[0, y, 0.11]}>
        <planeGeometry args={[width, height]} />
        <Glow color={color} />
      </mesh>
    </>
  );
}

const TRIPOD_LEGS = [
  { position: [-0.5, 0.4, -0.3], tilt: -0.3 },
  { position: [0, 0.4, 0.5], tilt: 0 },
  { position: [0.5, 0.4, -0.3], tilt: 0.3 },
] as const;

function LightStand({ side }: { side: -1 | 1 }) {
  return (
    <group position={[side * 6.2, 0, 1.5]} rotation={[0, -side * 0.5, 0]}>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 3.2, 8]} />
        <Steel />
      </mesh>
      <Lamp y={3.3} width={1.15} height={0.22} color="#f2f6f5" />
      <Lamp y={2.8} width={0.95} height={0.15} color="#cfd6d4" />
      {TRIPOD_LEGS.map(({ position, tilt }) => (
        <mesh key={position.join()} position={[...position]} rotation={[0, 0, tilt]}>
          <cylinderGeometry args={[0.025, 0.025, 1, 6]} />
          <Steel />
        </mesh>
      ))}
    </group>
  );
}

export function Room() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#2a2c2c" roughness={0.75} metalness={0.2} />
      </mesh>
      <Runway />
      <BackWall />
      {SIDES.map((side) => (
        <LightStand key={side} side={side} />
      ))}
    </group>
  );
}
