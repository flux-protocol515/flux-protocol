import type { ReactNode } from "react";
import type { ChainId } from "@flux/domain";
import { ChainBadge } from "@/components/ui/ChainBadge";
import styles from "./TransferForm.module.css";

type TransferEndpointProps = { label: string; chainId: ChainId; asset: string; children: ReactNode };

/** One side of the transfer (From / To): chain, asset and its input. */
export function TransferEndpoint({ label, chainId, asset, children }: TransferEndpointProps) {
  return (
    <fieldset className={styles.endpoint}>
      <legend className="visually-hidden">
        {label}: {asset}
      </legend>
      <div className={styles.endpointHead}>
        <span className={styles.endpointLabel} aria-hidden>
          {label}
        </span>
        <ChainBadge chainId={chainId} />
      </div>
      {children}
    </fieldset>
  );
}
