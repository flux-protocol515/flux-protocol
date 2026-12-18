"use client";
import { useViewport } from "@/hooks/useViewport";

const DESIGN_WIDTH = 1920;
const MIN_WIDTH = 900;
const STROKE = { stroke: "rgba(232,232,227,0.85)", strokeWidth: 1.2, fill: "none" } as const;

/** Builds the bracket paths for the current viewport. Values are in 1920px design units. */
function framePaths(width: number, height: number) {
  const s = (n: number) => (n * width) / DESIGN_WIDTH;
  const top = s(150);
  const bottom = height - s(40);
  const w = width;
  return {
    leftTop: `M${s(320)},${top} H${s(84)} L${s(64)},${top + s(16)} M${s(36)},${top - s(4)} V${top + s(14)}`,
    leftSide: `M${s(36)},${top + s(14)} V${bottom - s(24)} L${s(60)},${bottom} H${s(325)} L${s(310)},${bottom - s(14)}`,
    rightTop: `M${w - s(320)},${top} H${w - s(60)} L${w - s(40)},${top + s(16)}`,
    rightSide: `M${w - s(28)},${top + s(10)} V${bottom - s(40)} L${w - s(56)},${bottom} H${w - s(325)} L${w - s(310)},${bottom - s(14)}`,
    ticks: `M${s(540)},${height - s(6)} V${height - s(16)} H${s(552)} M${w - s(540)},${height - s(6)} V${height - s(16)} H${w - s(552)}`,
  };
}

/** Outer bracket frame drawn over the scene. Hidden on small screens. */
export function HudFrame() {
  const { width, height } = useViewport();
  if (width < MIN_WIDTH) return null;
  const paths = framePaths(width, height);
  return (
    <svg className="hud-frame" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <path {...STROKE} d={paths.leftTop} />
      <path {...STROKE} d={paths.leftSide} />
      <path {...STROKE} d={paths.rightTop} />
      <path {...STROKE} d={paths.rightSide} />
      <path {...STROKE} strokeWidth={1} d={paths.ticks} />
    </svg>
  );
}
