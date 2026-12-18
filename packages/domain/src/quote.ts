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
  estimatedDurationSeconds?: number;
  priceImpactBps?: number;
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
