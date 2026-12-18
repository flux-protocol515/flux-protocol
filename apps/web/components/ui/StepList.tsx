import { cx } from "@/lib/cx";
import styles from "./StepList.module.css";

export type Step = { title: string; description: string };

type StepListProps = {
  steps: readonly Step[];
  /** Index of the active step. Earlier steps show as done; omit to show a neutral list. */
  current?: number;
  direction?: "vertical" | "horizontal";
};

function stepState(index: number, current?: number) {
  if (current === undefined) return undefined;
  if (index < current) return styles.done;
  return index === current ? styles.current : undefined;
}

export function StepList({ steps, current, direction = "vertical" }: StepListProps) {
  return (
    <ol className={cx(styles.list, direction === "horizontal" && styles.horizontal)}>
      {steps.map((step, index) => (
        <li
          key={step.title}
          className={cx(styles.step, stepState(index, current))}
          aria-current={index === current ? "step" : undefined}
        >
          <span className={styles.marker} aria-hidden />
          <div>
            <p className={styles.title}>{step.title}</p>
            <p className={styles.description}>{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
