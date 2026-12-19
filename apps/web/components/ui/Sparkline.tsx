import styles from "./Sparkline.module.css";

const WIDTH = 100;
const HEIGHT = 32;

type SparklineProps = { points: readonly number[] };

/** Small trend line in the current text color. Decorative: the figure next to it says the same. */
export function Sparkline({ points }: SparklineProps) {
  if (points.length < 2) return <span className={styles.line} aria-hidden />;
  const low = Math.min(...points);
  const spread = Math.max(...points) - low;
  const y = (value: number) => (spread === 0 ? HEIGHT / 2 : HEIGHT - ((value - low) / spread) * HEIGHT);
  const path = points.map((value, index) => `${(index / (points.length - 1)) * WIDTH},${y(value)}`).join(" ");
  return (
    <svg
      className={styles.line}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      <polygon className={styles.area} points={`0,${HEIGHT} ${path} ${WIDTH},${HEIGHT}`} />
      <polyline className={styles.stroke} points={path} />
    </svg>
  );
}
