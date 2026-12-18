"use client";
import { useSyncExternalStore } from "react";

const FALLBACK = "1920x1080";

function subscribe(onChange: () => void) {
  addEventListener("resize", onChange);
  return () => removeEventListener("resize", onChange);
}

export function useViewport(): { width: number; height: number } {
  const size = useSyncExternalStore(
    subscribe,
    () => `${innerWidth}x${innerHeight}`,
    () => FALLBACK,
  );
  const [width = 1920, height = 1080] = size.split("x").map(Number);
  return { width, height };
}
