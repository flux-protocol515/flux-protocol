"use client";
import { useNow } from "@/hooks/useNow";

const CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

function clockParts(now: number | null) {
  const parts = now === null ? [] : CLOCK.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "--";
  return { period: pick("dayPeriod"), minute: pick("minute"), second: pick("second") };
}

/** Vertical labels on both edges: a UTC clock on the left, both chains and their bridge on the right. */
export function HudSideLabels() {
  const { period, minute, second } = clockParts(useNow(1000));
  return (
    <>
      <div className="vlabels left" aria-hidden>
        <span>UTC</span>
        <span>{period}</span>
        <span>{minute}</span>
        <span>{second}</span>
        <span>Sui / RH</span>
      </div>
      <div className="vlabels right" aria-hidden>
        <span>CCTP</span>
        <span>Sui</span>
        <span>PATH</span>
        <span>RH-EVM</span>
        <span>FLUX v1.0</span>
      </div>
    </>
  );
}
