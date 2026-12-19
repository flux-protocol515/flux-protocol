import { CHAINS, type ChainId } from "@flux/domain";
import { explorerTxUrl } from "@/lib/explorer";
import { shortAddress } from "@/lib/sui";
import styles from "./TransactionHashLink.module.css";

export function TransactionHashLink({ chain, hash }: { chain: ChainId; hash: string }) {
  const chainName = CHAINS.find((item) => item.id === chain)?.name ?? chain;
  return (
    <a
      className={styles.link}
      href={explorerTxUrl[chain](hash)}
      target="_blank"
      rel="noreferrer"
      title={hash}
      aria-label={`View transaction ${hash} on ${chainName} explorer (opens in a new tab)`}
    >
      {shortAddress(hash)}
    </a>
  );
}
