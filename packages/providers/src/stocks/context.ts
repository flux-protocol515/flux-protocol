import type { StocksDeployment } from "@flux/domain";
import type { Address, PublicClient } from "viem";

/** Read access to the stock tokens, their pools and their price feeds on Robinhood Chain. */
export type StocksContext = { robinhood: PublicClient; usdg: Address; stocks: StocksDeployment };
