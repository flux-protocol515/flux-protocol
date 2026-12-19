import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { Tone } from "./tone";
import styles from "./Badge.module.css";

export function Badge({
  tone = "neutral",
  dot = true,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={cx(styles.badge, styles[tone])}>
      {dot && <span className={styles.dot} aria-hidden />}
      {children}
    </span>
  );
}
