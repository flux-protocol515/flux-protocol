"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils } from "three";

const CAMERA_POSITION = [0, 1.9, 9.5] as const;
const BASE_PITCH = 0.12;
const EASING = 0.06;

type LookState = { yaw: number; pitch: number; targetYaw: number; targetPitch: number };
type Pointer = { down: boolean; x: number; y: number; nx: number; ny: number };

/** Feeds pointer movement into the refs; dragging changes the look target. */
function usePointerLook(target: HTMLElement, pointerRef: RefObject<Pointer>, lookRef: RefObject<LookState>) {
  useEffect(() => {
    const p = pointerRef.current;
    const l = lookRef.current;
    const down = (e: PointerEvent) => Object.assign(p, { down: true, x: e.clientX, y: e.clientY });
    const up = () => (p.down = false);
    const move = (e: PointerEvent) => {
      p.nx = e.clientX / innerWidth - 0.5;
      p.ny = e.clientY / innerHeight - 0.5;
      if (!p.down) return;
      l.targetYaw = MathUtils.clamp(l.targetYaw + (e.clientX - p.x) * 0.004, -1.1, 1.1);
      l.targetPitch = MathUtils.clamp(l.targetPitch + (e.clientY - p.y) * 0.003, -0.35, 0.45);
      Object.assign(p, { x: e.clientX, y: e.clientY });
    };
    target.addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    addEventListener("pointermove", move);
    return () => {
      target.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("pointermove", move);
    };
  }, [target, pointerRef, lookRef]);
}

/** Drag to look around; the camera also drifts slightly with the mouse. */
export function LookControls() {
  const gl = useThree((state) => state.gl);
  const pointerRef = useRef<Pointer>({ down: false, x: 0, y: 0, nx: 0, ny: 0 });
  const lookRef = useRef<LookState>({ yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 });
  usePointerLook(gl.domElement, pointerRef, lookRef);

  useFrame(({ camera }) => {
    const l = lookRef.current;
    const p = pointerRef.current;
    l.yaw += (l.targetYaw + p.nx * 0.08 - l.yaw) * EASING;
    l.pitch += (l.targetPitch + p.ny * 0.05 - l.pitch) * EASING;
    camera.position.set(...CAMERA_POSITION);
    camera.rotation.order = "YXZ";
    camera.rotation.y = l.yaw;
    camera.rotation.x = BASE_PITCH + l.pitch;
  });
  return null;
}
