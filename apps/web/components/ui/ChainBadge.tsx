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
      <Image className={styles.mark} src={CHAIN_MARKS[chainId]} width={36} height={36} alt="" unoptimized />
      {chain?.name ?? chainId}
    </span>
  );
}
