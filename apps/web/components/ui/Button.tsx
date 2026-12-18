import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";
import styles from "./Button.module.css";

type ButtonStyle = {
  variant?: "primary" | "secondary" | "ghost";
  size?: "md" | "lg";
  block?: boolean;
  /** Cut bottom-right corner, matching the HUD launch button. */
  notched?: boolean;
};

function buttonClassName({ variant = "primary", size = "md", block, notched }: ButtonStyle, extra?: string) {
  return cx(
    styles.button,
    styles[variant],
    size === "lg" && styles.lg,
    block && styles.block,
    notched && styles.notched,
    extra,
  );
}

export function Button({
  variant,
  size,
  block,
  notched,
  className,
  type = "button",
  ...props
}: ButtonStyle & ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, block, notched }, className)}
      {...props}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  block,
  notched,
  className,
  ...props
}: ButtonStyle & ComponentProps<typeof Link>) {
  return <Link className={buttonClassName({ variant, size, block, notched }, className)} {...props} />;
}
