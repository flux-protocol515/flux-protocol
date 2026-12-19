import { formatEther, parseEther } from "viem";
import type { Keeper } from "../keeper/keeper";
import type { Job } from "./types";

type Minimums = { KEEPER_MIN_PARENT_ETH: string; KEEPER_MIN_ROBINHOOD_ETH: string };
type GasWallet = { chain: string; balance: bigint; minimum: bigint };

export const findLowWallets = (wallets: readonly GasWallet[]): GasWallet[] =>
  wallets.filter(({ balance, minimum }) => balance < minimum);

/** Warns before the keeper runs out of gas, when transfers would stop halfway until it is refilled. */
export function checkKeeperBalanceJob(keeper: Keeper, minimums: Minimums): Job {
  const { address } = keeper.wallet.account;
  return {
    name: "check-keeper-balance",
    async run(logger) {
      const [parent, robinhood] = await Promise.all([
        keeper.parentChain.getBalance({ address }),
        keeper.robinhood.getBalance({ address }),
      ]);
      const low = findLowWallets([
        { chain: "parent", balance: parent, minimum: parseEther(minimums.KEEPER_MIN_PARENT_ETH) },
        { chain: "robinhood", balance: robinhood, minimum: parseEther(minimums.KEEPER_MIN_ROBINHOOD_ETH) },
      ]);
      for (const { chain, balance, minimum } of low)
        logger.error(
          { alert: "KEEPER_GAS_LOW", chain, balance: formatEther(balance), minimum: formatEther(minimum) },
          "keeper needs more ETH",
        );
    },
  };
}
