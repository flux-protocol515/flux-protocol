// Shared materials so meshes describe shape only.
export const BrushedMetal = ({ color }: { color: string }) => (
  <meshStandardMaterial color={color} metalness={0.3} roughness={0.38} />
);
export const Steel = () => <meshStandardMaterial color="#333" metalness={0.8} />;
export const Glow = ({ color = "#ffffff" }: { color?: string }) => (
  <meshBasicMaterial color={color} toneMapped={false} />
);
