import type { ReactNode } from "react";
import styles from "./Section.module.css";

/** Landing page section with consistent spacing and an anchor id for the HUD menu. */
export function Section({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.section}>
      <div className={styles.inner}>{children}</div>
    </section>
  );
}
