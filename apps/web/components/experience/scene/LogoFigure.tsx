"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ExtrudeGeometry, Shape, type Group } from "three";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { LOGO_BARS, LOGO_MARK_SIZE, type LogoBar } from "@/lib/logo-mark";
import { BrushedMetal } from "./materials";

const HEIGHT = 2.9;
const SCALE = HEIGHT / LOGO_MARK_SIZE.height;
const DEPTH = 0.42;
const BEVEL = 0.025;
/** How far each layer steps forward, so the white bar overlaps the stem like in the flat logo. */
const LAYER_STEP = 0.2;
/** High enough for the light bars to clear the landing headline. */
const CENTER_Y = 2.75;
const REST_ANGLE = -0.38;

/** Centers the mark on its own middle and flips y, because three.js points up. */
function toShape({ points }: LogoBar): Shape {
  const shape = new Shape();
  points.forEach(([x, y], index) => {
    const sceneX = (x - LOGO_MARK_SIZE.width / 2) * SCALE;
    const sceneY = (LOGO_MARK_SIZE.height / 2 - y) * SCALE;
    if (index === 0) shape.moveTo(sceneX, sceneY);
    else shape.lineTo(sceneX, sceneY);
  });
  shape.closePath();
  return shape;
}

function Bar({ bar }: { bar: LogoBar }) {
  const geometry = useMemo(
    () =>
      new ExtrudeGeometry(toShape(bar), {
        depth: DEPTH,
        bevelSize: BEVEL,
        bevelThickness: BEVEL,
        bevelOffset: -BEVEL,
        bevelSegments: 3,
      }),
    [bar],
  );
  return (
    <mesh geometry={geometry} position={[0, 0, bar.layer * LAYER_STEP - DEPTH / 2]}>
      <BrushedMetal color={bar.color} />
    </mesh>
  );
}

/** The FLUX mark floating above the platform. It sways instead of spinning, so it never reads mirrored. */
export function LogoFigure() {
  const group = useRef<Group>(null);
  const still = useReducedMotion();
  useFrame(({ clock }) => {
    if (!group.current || still) return;
    const t = clock.elapsedTime;
    group.current.position.y = CENTER_Y + Math.sin(t * 1.1) * 0.08;
    group.current.rotation.y = REST_ANGLE * Math.cos(t * 0.35);
  });
  return (
    <group ref={group} position={[0, CENTER_Y, 0]} rotation={[0, REST_ANGLE, 0]}>
      {LOGO_BARS.map((bar) => (
        <Bar key={bar.id} bar={bar} />
      ))}
    </group>
  );
}
