import { Logo } from "./Logo";

type LogoFrameProps = { className?: string; markClassName?: string };

/** Brand mark inside the angled HUD bracket. Size comes from the className. */
export function LogoFrame({ className, markClassName }: LogoFrameProps) {
  return (
    <span className={className}>
      <svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden>
        <path
          d="M1.5,1.5 H298.5 V40 L250,88.5 H1.5 Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.85"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <Logo className={markClassName} />
    </span>
  );
}
