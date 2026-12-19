"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import styles from "./Hero.module.css";

/** Copyable contract-address badge shown in the hero when `CA_FLUX` is configured. */
export function CaBadge({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      // Clipboard may be unavailable in restricted contexts; ignore silently.
    }
  }

  return (
    <button
      type="button"
      className={cx(styles.caBadge, copied && styles.caCopied)}
      onClick={() => void handleCopy()}
      aria-label={copied ? "Contract address copied" : `Copy contract address ${address}`}
      title={copied ? "Copied" : "Click to copy"}
    >
      <span className={styles.caPrefix}>CA :</span>
      <span className={styles.caValue}>{address}</span>
      <Icon name={copied ? "check" : "copy"} size="sm" />
    </button>
  );
}
