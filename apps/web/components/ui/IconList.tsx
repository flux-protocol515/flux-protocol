import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";
import styles from "./IconList.module.css";

type IconListProps = { items: readonly string[]; icon: IconName; muted?: boolean; className?: string };

/** Short statements, each led by the same icon (checks, notes, warnings). */
export function IconList({ items, icon, muted, className }: IconListProps) {
  return (
    <ul className={cx(styles.list, muted && styles.muted, className)}>
      {items.map((item) => (
        <li key={item} className={styles.item}>
          <Icon name={icon} size="sm" className={styles.icon} />
          {item}
        </li>
      ))}
    </ul>
  );
}
