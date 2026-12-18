// Shared materials so meshes describe shape only.
export const Chrome = () => <meshStandardMaterial color="#e6ebea" metalness={0.55} roughness={0.28} />;
export const DarkMetal = () => <meshStandardMaterial color="#1a1a1a" metalness={0.6} roughness={0.4} />;
export const Steel = () => <meshStandardMaterial color="#333" metalness={0.8} />;
export const Glow = ({ color = "#ffffff" }: { color?: string }) => (
  <meshBasicMaterial color={color} toneMapped={false} />
);
