import { LOGO_BARS, LOGO_MARK_SIZE } from "@/lib/logo-mark";

/** The FLUX symbol on its own. Decorative: the name next to it carries the meaning. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_MARK_SIZE.width} ${LOGO_MARK_SIZE.height}`}
      className={className}
      aria-hidden
      focusable="false"
    >
      {LOGO_BARS.map(({ id, color, points }) => (
        <polygon key={id} points={points.map((point) => point.join(",")).join(" ")} fill={color} />
      ))}
    </svg>
  );
}
