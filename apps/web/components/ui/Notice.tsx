import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { Tone } from "./tone";
import styles from "./Notice.module.css";

type NoticeProps = { tone?: Tone; title: string; children?: ReactNode; live?: boolean };

/** Short message box. Set `live` when it appears in response to a user action. */
export function Notice({ tone = "info", title, children, live }: NoticeProps) {
  return (
    <div className={cx(styles.notice, styles[tone])} role={live ? "status" : undefined}>
      <p className={styles.title}>{title}</p>
      {children && <div className={styles.body}>{children}</div>}
    </div>
  );
}
