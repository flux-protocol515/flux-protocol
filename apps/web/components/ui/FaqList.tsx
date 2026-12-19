import { Icon } from "./Icon";
import styles from "./FaqList.module.css";

export type FaqItem = { question: string; answer: string };

/** Questions that open on click. Uses native details, so it works without JavaScript. */
export function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className={styles.list}>
      {items.map((item) => (
        <details key={item.question} className={styles.item}>
          <summary className={styles.question}>
            {item.question}
            <Icon name="plus" size="sm" className={styles.open} />
            <Icon name="minus" size="sm" className={styles.close} />
          </summary>
          <p className={styles.answer}>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
