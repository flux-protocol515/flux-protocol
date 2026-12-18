"use client";
import { useSyncExternalStore } from "react";

type Ticker = { subscribe: (onTick: () => void) => () => void; read: () => number };

const tickers = new Map<number, Ticker>();

/** One shared interval per period, started on first subscriber and stopped after the last. */
function createTicker(periodMs: number): Ticker {
  const listeners = new Set<() => void>();
  let now = Date.now();
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    read: () => now,
    subscribe(onTick) {
      listeners.add(onTick);
      timer ??= setInterval(() => {
        now = Date.now();
        listeners.forEach((listener) => listener());
      }, periodMs);
      return () => {
        listeners.delete(onTick);
        if (listeners.size > 0) return;
        clearInterval(timer);
        timer = undefined;
      };
    },
  };
}

function tickerFor(periodMs: number): Ticker {
  const existing = tickers.get(periodMs);
  if (existing) return existing;
  const ticker = createTicker(periodMs);
  tickers.set(periodMs, ticker);
  return ticker;
}

/** Current time in ms, refreshed every `periodMs`. Returns null during server rendering. */
export function useNow(periodMs: number): number | null {
  const ticker = tickerFor(periodMs);
  return useSyncExternalStore(ticker.subscribe, ticker.read, () => null);
}
