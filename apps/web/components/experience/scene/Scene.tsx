"use client";
// Hangar scene behind the landing page: light-disc ceiling, runway, ring platform
// and the floating 3D logo. Drag to look around.
import { Canvas } from "@react-three/fiber";
import { Ceiling } from "./Ceiling";
import { LogoFigure } from "./LogoFigure";
import { LookControls } from "./LookControls";
import { Platform } from "./Platform";
import { Room } from "./Room";

const BACKGROUND = "#050505";

function Lights() {
  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={["#dfe7e5", "#0a0a0a", 0.5]} />
      <spotLight
        position={[0, 7, 1]}
        angle={0.55}
        penumbra={0.6}
        intensity={120}
        distance={20}
        color="#f4fbf9"
        target-position={[0, 2, 0]}
      />
      <pointLight position={[0, 6.5, 4]} intensity={25} distance={14} color="#dfe7e5" />
      <pointLight position={[-6, 3.3, 2]} intensity={10} distance={9} />
      <pointLight position={[6, 3.3, 2]} intensity={10} distance={9} />
    </>
  );
}

export default function Scene() {
  return (
    <div className="scene">
      <Canvas dpr={[1, 1.75]} camera={{ fov: 58, near: 0.1, far: 80, position: [0, 1.9, 9.5] }}>
        <color attach="background" args={[BACKGROUND]} />
        <fog attach="fog" args={[BACKGROUND, 10, 26]} />
        <Lights />
        <Room />
        <Ceiling />
        <Platform />
        <LogoFigure />
        <LookControls />
      </Canvas>
    </div>
  );
}
