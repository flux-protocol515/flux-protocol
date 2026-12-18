"use client";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  addEventListener("scroll", onChange, { passive: true });
  return () => removeEventListener("scroll", onChange);
}

/** True once the page has scrolled further than `ratio` of the viewport height. */
export function useScrolledPast(ratio: number): boolean {
  return useSyncExternalStore(
    subscribe,
    () => scrollY > innerHeight * ratio,
    () => false,
  );
}
