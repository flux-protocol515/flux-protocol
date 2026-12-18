import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { Tone } from "./tone";
import styles from "./Badge.module.css";

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx(styles.badge, styles[tone])}>
      <span className={styles.dot} aria-hidden />
      {children}
    </span>
  );
}
