import { Icon, type IconName } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import styles from "./FeatureCard.module.css";

export type Feature = { icon: IconName; title: string; description: string };

export function FeatureCard({ icon, title, description }: Feature) {
  return (
    <Panel className={styles.card}>
      <span className={styles.icon}>
        <Icon name={icon} />
      </span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
    </Panel>
  );
}
