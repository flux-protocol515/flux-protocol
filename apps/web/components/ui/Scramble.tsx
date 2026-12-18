"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useMediaQuery";

const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEFX%$&";
const NOISE_WIDTH = 6;
const BLANK = "\u00a0";

type ScrambleOptions = { delay?: number; speed?: number };

function randomGlyph(): string {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "#";
}

/** One animation frame: revealed characters, then a short band of noise, then blanks. */
function scrambleFrame(text: string, revealed: number): string {
  return Array.from(text, (char, index) => {
    if (index < revealed || char === " ") return char;
    return index < revealed + NOISE_WIDTH ? randomGlyph() : BLANK;
  }).join("");
}

/** Decodes text from random glyphs, left to right (the "terminal" effect used across the HUD). */
export function useScramble(text: string, { delay = 0, speed = 28 }: ScrambleOptions = {}): string {
  const reducedMotion = useReducedMotion();
  const [frame, setFrame] = useState({ text, value: "" });

  useEffect(() => {
    if (reducedMotion) return;
    let start = 0;
    let raf = 0;
    const tick = (time: number) => {
      start ||= time;
      const revealed = Math.max(0, Math.floor((time - start - delay) / speed));
      const done = revealed >= text.length;
      setFrame({ text, value: done ? text : scrambleFrame(text, revealed) });
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, delay, speed, reducedMotion]);

  if (reducedMotion) return text;
  return frame.text === text ? frame.value : "";
}

type ScrambleProps = ScrambleOptions & {
  text: string;
  className?: string;
  as?: "span" | "p" | "div" | "h1" | "h2";
};

export function Scramble({ text, delay, speed, className, as: Tag = "span" }: ScrambleProps) {
  const value = useScramble(text, { delay, speed });
  return (
    <Tag className={className}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden>{value || BLANK}</span>
    </Tag>
  );
}

const HOVER_COOLDOWN_MS = 400;

/** Re-scrambles the text on hover. */
export function HoverScramble({ text }: { text: string }) {
  const [round, setRound] = useState(0);
  const lastRun = useRef(0);
  const replay = () => {
    const now = performance.now();
    if (now - lastRun.current < HOVER_COOLDOWN_MS) return;
    lastRun.current = now;
    setRound((value) => value + 1);
  };
  return (
    <span onMouseEnter={replay}>
      <Scramble key={round} text={text} speed={round ? 18 : 30} />
    </span>
  );
}
