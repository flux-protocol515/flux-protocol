"use client";
import { useNow } from "@/hooks/useNow";
import { cx } from "@/lib/cx";

const SEGMENTS = 46;
const SCAN_PERIOD_MS = 140;
const SCAN_WIDTH = 3;
const RIGHT_BARS = [
  [0.07, 0.14],
  [0.36, 0.18],
  [0.66, 0.12],
] as const;
const SEGMENT_INDEXES = Array.from({ length: SEGMENTS }, (_, i) => i);

/** Left ruler with a travelling gap (like a scanner) and static bars on the right. */
export function HudRulers() {
  const now = useNow(SCAN_PERIOD_MS) ?? 0;
  const gapAt = Math.floor(now / SCAN_PERIOD_MS) % (SEGMENTS + 8);
  return (
    <>
      <div className="ruler-left" aria-hidden>
        {SEGMENT_INDEXES.map((i) => (
          <i key={i} className={cx(i > gapAt - SCAN_WIDTH && i <= gapAt && "off")} />
        ))}
      </div>
      <div className="ruler-right" aria-hidden>
        {RIGHT_BARS.map(([top, height]) => (
          <i key={top} style={{ top: `${top * 100}%`, height: `${height * 100}%` }} />
        ))}
      </div>
    </>
  );
}
