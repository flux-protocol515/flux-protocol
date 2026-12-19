import { BRAND } from "@/lib/content/brand";
import { cx } from "@/lib/cx";
import styles from "./Logo.module.css";
import { LogoMark } from "./LogoMark";

/** Symbol and name side by side. Both scale with the font size of the className. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx(styles.logo, className)}>
      <LogoMark className={styles.mark} />
      <span className={styles.name}>{BRAND}</span>
    </span>
  );
}
