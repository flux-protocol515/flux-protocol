import { CHAINS, type ChainId } from "@flux/domain";
import { Icon, type IconName } from "./Icon";
import styles from "./ChainBadge.module.css";

const CHAIN_MARKS: Record<ChainId, IconName> = { sui: "drop", robinhood: "feather" };

export function ChainBadge({ chainId }: { chainId: ChainId }) {
  const chain = CHAINS.find((item) => item.id === chainId);
  return (
    <span className={styles.chain}>
      <span className={styles.mark}>
        <Icon name={CHAIN_MARKS[chainId]} size="sm" />
      </span>
      {chain?.name ?? chainId}
    </span>
  );
}
