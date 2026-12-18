"use client";
import type { Network } from "@flux/domain";
import { isNetworkAvailable } from "@/lib/network";
import { cx } from "@/lib/cx";
import { useNetwork } from "./NetworkProvider";
import styles from "./NetworkSwitch.module.css";

const NETWORKS: { id: Network; label: string }[] = [
  { id: "testnet", label: "Testnet" },
  { id: "mainnet", label: "Mainnet" },
];

/** Header network selector for switching between Testnet and Mainnet. */
export function NetworkSwitch() {
  const { network, setNetwork } = useNetwork();
  return (
    <select
      aria-label="Network"
      className={cx(styles.select, network === "mainnet" ? styles.mainnet : styles.testnet)}
      value={network}
      onChange={(event) => setNetwork(event.target.value as Network)}
    >
      {NETWORKS.map((item) => {
        const available = isNetworkAvailable(item.id);
        return (
          <option key={item.id} value={item.id} disabled={!available}>
            {available ? item.label : `${item.label} (Soon)`}
          </option>
        );
      })}
    </select>
  );
}
