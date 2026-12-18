import type { ReactNode } from "react";
import styles from "./Columns.module.css";

/** Main content with a narrower side column; stacks on small screens. */
export function Columns({ main, aside }: { main: ReactNode; aside: ReactNode }) {
  return (
    <div className={styles.columns}>
      <div className={styles.stack}>{main}</div>
      <div className={styles.stack}>{aside}</div>
    </div>
  );
}
