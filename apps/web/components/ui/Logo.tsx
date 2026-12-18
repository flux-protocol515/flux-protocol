import { BRAND } from "@/lib/content/brand";
import { cx } from "@/lib/cx";
import styles from "./Logo.module.css";

export function Logo({ className }: { className?: string }) {
  return <span className={cx(styles.logo, className)}>{BRAND}</span>;
}
