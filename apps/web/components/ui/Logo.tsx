import { BRAND } from "@/lib/content/brand";
import { cx } from "@/lib/cx";
import styles from "./Logo.module.css";
import { LogoMark } from "./LogoMark";

/** The symbol is the F of the name, so only the other letters follow it. */
const LETTERS_AFTER_MARK = BRAND.slice(1);

/** The name as one word. Symbol and letters scale with the font size of the className. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx(styles.logo, className)} role="img" aria-label={BRAND}>
      <LogoMark className={styles.mark} />
      <span className={styles.name} aria-hidden>
        {LETTERS_AFTER_MARK}
      </span>
    </span>
  );
}
