import type { ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./Disclosure.module.css";

/** Panel that opens on click. Uses native details, so keyboards and screen readers work as usual. */
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={styles.disclosure}>
      <summary className={styles.summary}>
        {title}
        <Icon name="plus" size="sm" className={styles.open} />
        <Icon name="minus" size="sm" className={styles.close} />
      </summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
