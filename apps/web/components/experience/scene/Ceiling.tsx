import { DoubleSide } from "three";

const DISC_SPACING = 1.25;
const DISC_RADIUS_LIMIT = 5;

// Diamond-shaped grid of light discs.
const DISCS: [number, number][] = [];
for (let i = -4; i <= 4; i++) {
  for (let j = -4; j <= 4; j++) {
    if (Math.abs(i) + Math.abs(j) <= DISC_RADIUS_LIMIT) {
      DISCS.push([(i - j) * DISC_SPACING, (i + j) * DISC_SPACING - 1]);
    }
  }
}

export function Ceiling() {
  return (
    <group position={[0, 7.2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0b0b0b" side={DoubleSide} />
      </mesh>
      {DISCS.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, -0.05, z]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.55, 40]} />
          <meshBasicMaterial color="#9ea6a4" side={DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      {[0.785, -0.785].map((angle) => (
        <mesh key={angle} position={[0, -0.25, -1]} rotation={[0, angle, 0]}>
          <boxGeometry args={[16, 0.06, 0.06]} />
          <meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}
