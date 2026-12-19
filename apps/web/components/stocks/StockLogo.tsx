"use client";
import { useState } from "react";
import type { StockView } from "@flux/domain";
import { getActiveNetworkConfig } from "@/lib/network";
import styles from "./StockLogo.module.css";

/** Decorative: the name always stands next to it. Shows the first letter when there is no logo. */
export function StockLogo({ stock }: { stock: StockView }) {
  const [failed, setFailed] = useState(false);
  if (!stock.logoPath || failed)
    return (
      <span className={styles.logo} aria-hidden>
        {stock.symbol.charAt(0)}
      </span>
    );
  // The API already serves small cached files, so the image optimizer would only add a hop.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.logo}
      src={new URL(stock.logoPath, getActiveNetworkConfig().apiUrl).href}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
