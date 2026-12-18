import { cx } from "@/lib/cx";
import styles from "./SectionHeading.module.css";

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "start" | "center";
  /** Heading level; page headers use h1. */
  as?: "h1" | "h2";
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
  as: Heading = "h2",
}: SectionHeadingProps) {
  return (
    <div className={cx(styles.heading, align === "center" && styles.center)}>
      <span className={styles.eyebrow}>{eyebrow}</span>
      <Heading className={styles.title}>{title}</Heading>
      {description && <p className={styles.description}>{description}</p>}
    </div>
  );
}
