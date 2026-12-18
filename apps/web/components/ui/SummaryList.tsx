import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import styles from "./SummaryList.module.css";

export type SummaryItem = { label: string; value?: ReactNode; placeholder?: string };

/** Label/value rows. Missing values show a placeholder instead of an invented number. */
export function SummaryList({ items }: { items: readonly SummaryItem[] }) {
  return (
    <dl className={styles.list}>
      {items.map(({ label, value, placeholder = "Not available" }) => (
        <div key={label} className={styles.row}>
          <dt className={styles.label}>{label}</dt>
          <dd className={cx(styles.value, !value && styles.pending)}>{value ?? placeholder}</dd>
        </div>
      ))}
    </dl>
  );
}
