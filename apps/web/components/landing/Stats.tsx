import { LANDING_DATA } from "@/lib/data";
import { Section } from "./Section";
import styles from "./Stats.module.css";

export function Stats() {
  return (
    <Section>
      <dl className={styles.stats}>
        {LANDING_DATA.stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
            <dt className={styles.label}>{stat.label}</dt>
            <dd className={styles.value}>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
