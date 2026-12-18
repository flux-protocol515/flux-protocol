"use client";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { cx } from "@/lib/cx";

const GLYPHS = "!<>-_/[]{}=+*^?#%$&|'\"0123456789";
const TICK_MS = 60;
const MAX_STEP = 6;
const FADE_DELAY_MS = 400;
const RINGS = [40, 62, 80, 100, 118, 135];
const CROSSES = [
  [-30, -18],
  [30, -18],
  [-35, 12],
  [35, 12],
  [-24, 22],
  [24, 22],
];

const randomGlyphs = (length: number) =>
  Array.from({ length }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join("");

type Progress = { value: number; noise: [string, string] };

/** Counts from 0 to 100 with random steps, then calls onDone. */
function useLoadingProgress(onDone: () => void): Progress {
  const [progress, setProgress] = useState<Progress>({ value: 0, noise: ["", ""] });
  useEffect(() => {
    let value = 0;
    const timer = setInterval(() => {
      value = Math.min(100, value + Math.ceil(Math.random() * MAX_STEP));
      setProgress({ value, noise: [`${randomGlyphs(5)}\n${randomGlyphs(3)}`, randomGlyphs(5)] });
      if (value < 100) return;
      clearInterval(timer);
      setTimeout(onDone, FADE_DELAY_MS);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [onDone]);
  return progress;
}

function Backdrop() {
  return (
    <div className="pre-rings" aria-hidden>
      {RINGS.map((size) => (
        <span key={size} style={{ width: `${size}vmin`, height: `${size}vmin` }} />
      ))}
      <div className="pre-grid" />
      {CROSSES.map(([x, y]) => (
        <div key={`${x}:${y}`} className="pre-cross" style={{ transform: `translate(${x}vmin, ${y}vmin)` }} />
      ))}
    </div>
  );
}

function Readout({ progress: { value, noise } }: { progress: Progress }) {
  const decoding = value < 60;
  return (
    <div className="pre-logo">
      <Logo className="pre-logo-mark" />
      <span className="pre-data pre-data-left">
        {decoding ? noise[0] : `${(value / 9).toFixed(3)}\n${value * 3}`}
      </span>
      <span className="pre-data pre-data-bar pre-bar">{"/".repeat(Math.round(value / 11))}</span>
      <span className="pre-data pre-data-count">{String(value).padStart(2, "0")}</span>
      <span className="pre-data pre-data-right">{decoding ? noise[1] : (value * 3.6).toFixed(1)}</span>
    </div>
  );
}

type PreloaderProps = { done: boolean; onDone: () => void };

export function Preloader({ done, onDone }: PreloaderProps) {
  const progress = useLoadingProgress(onDone);
  return (
    <div className={cx("preloader", done && "is-done")} aria-hidden={done}>
      <Backdrop />
      <Readout progress={progress} />
    </div>
  );
}
