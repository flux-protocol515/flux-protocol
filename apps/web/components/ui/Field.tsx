import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";
import styles from "./Field.module.css";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** Label, helper text and error message around any form control. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-message`} className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-message`} className={styles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

type TextInputProps = Omit<ComponentProps<"input">, "size"> & {
  invalid?: boolean;
  suffix?: ReactNode;
  size?: "md" | "lg";
};

export function TextInput({ invalid, suffix, size = "md", className, id, ...props }: TextInputProps) {
  return (
    <div className={cx(styles.control, invalid && styles.invalid, className)}>
      <input
        id={id}
        className={cx(styles.input, size === "lg" && styles.large)}
        aria-invalid={invalid || undefined}
        aria-describedby={id ? `${id}-message` : undefined}
        {...props}
      />
      {suffix && <span className={styles.suffix}>{suffix}</span>}
    </div>
  );
}
