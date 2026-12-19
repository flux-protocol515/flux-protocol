import Image from "next/image";
import { CHAINS, type ChainId } from "@flux/domain";
import styles from "./ChainBadge.module.css";

const CHAIN_MARKS: Record<ChainId, string> = {
  sui: "/chains/sui.png",
  robinhood: "/chains/robinhood-chain.webp",
};

export function ChainBadge({ chainId }: { chainId: ChainId }) {
  const chain = CHAINS.find((item) => item.id === chainId);
  return (
    <span className={styles.chain}>
      <ChainLogo chainId={chainId} size={36} />
      {chain?.name ?? chainId}
    </span>
  );
}

export function chainIdByName(name: string): ChainId | undefined {
  const lower = name.toLowerCase();
  return CHAINS.find((item) => item.name.toLowerCase() === lower)?.id;
}

export function ChainLogo({ chainId, size }: { chainId: ChainId; size: number }) {
  return (
    <Image className={styles.mark} src={CHAIN_MARKS[chainId]} width={size} height={size} alt="" unoptimized />
  );
}
