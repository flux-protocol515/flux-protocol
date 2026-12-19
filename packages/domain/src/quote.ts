import type { ChainId } from "./chains";

// Quote shape normalized across all providers.
// All amounts are base unit strings.
export type RouteStep = {
  chain: ChainId | string;
  action: string;
  provider?: string;
  fromAsset?: string;
  toAsset?: string;
};

/** `network` pays the gas of the steps FLUX runs for the user; `delivery` is taken by the bridge. */
export type RouteFee = { type: "network" | "delivery"; amount: string };

export type RouteQuote = {
  quoteId: string;
  providerId: string;
  sourceChain: ChainId;
  sourceAsset: string;
  destinationChain: ChainId;
  destinationAsset: string;
  inputAmount: string;
  expectedOutput: string;
  minimumOutput?: string;
  /** In the destination asset, already deducted from expectedOutput and minimumOutput. */
  estimatedFee?: string;
  /** What estimatedFee is made of, in the destination asset. Source and destination count as 1:1. */
  fees?: RouteFee[];
  estimatedDurationSeconds?: number;
  priceImpactBps?: number;
  /** USD reference price per whole stock share (Chainlink or 30m pool TWAP), when quoting a stock. */
  referencePriceUsd?: string;
  expiresAt?: string;
  routeSteps: RouteStep[];
  executionPayload: unknown;
};

export type QuoteRequest = {
  sourceChain: ChainId;
  sourceAsset: string;
  destinationChain: ChainId;
  destinationAsset: string;
  amount: string;
  sender: string;
  recipient: string;
  slippageBps?: number;
};

export function isQuoteExpired(quote: Pick<RouteQuote, "expiresAt">, now: Date = new Date()): boolean {
  if (!quote.expiresAt) return false;
  return new Date(quote.expiresAt).getTime() <= now.getTime();
}
