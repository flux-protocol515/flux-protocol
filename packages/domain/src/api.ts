import type { TransactionStatus } from "./transaction-status";
import type { RouteLabel } from "./route-engine";
import type { RouteFee, RouteStep } from "./quote";

// Response shapes of the FLUX API, shared by apps/api and apps/web.
// Amounts are base unit strings; timestamps are ISO 8601.
export type QuoteView = {
  id: string;
  providerId: string;
  sourceChain: string;
  sourceAsset: string;
  destinationChain: string;
  destinationAsset: string;
  inputAmount: string;
  expectedOutput: string;
  minimumOutput: string | null;
  estimatedFee: string | null;
  fees: RouteFee[];
  estimatedDurationSeconds: number | null;
  priceImpactBps: number | null;
  referencePriceUsd?: string | null;
  routeSteps: RouteStep[];
  expiresAt: string | null;
  labels: RouteLabel[];
};

export type TransactionEventView = {
  previousStatus: TransactionStatus | null;
  status: TransactionStatus;
  at: string;
};

export type TransactionView = {
  id: string;
  quoteId: string;
  providerId: string;
  status: TransactionStatus;
  sender: string;
  recipient: string;
  sourceTxHash: string | null;
  destinationTxHash: string | null;
  errorCode: string | null;
  /** What the user sent, when known from the quote. */
  sourceAsset?: string | null;
  /** What the user asked for. Null on transfers from before it was recorded. */
  destinationAsset: string | null;
  /** What arrived, when it can differ from the quote: the stock, or USDG if the purchase failed. */
  settledAsset: string | null;
  settledAmount: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UnsignedTransactionView = { chain: string; payload: string; payloadHash: string };

export type AssetView = { chain: string; symbol: string; tokenAddress: string; decimals: number };

/** An asset pair the user can transfer; one entry even when several providers serve it. */
export type RouteView = { source: AssetView; destination: AssetView };

/** A stock the user can buy, or see with the reason why not. */
export type StockMarket = {
  /** Dollars per share. What a purchase really costs is in its quote. */
  price: number;
  /** The exchange has stopped trading this stock for now. */
  isHalted: boolean;
  /** Over 24 hours. Null when the stock has traded for less than that. */
  changePercent: number | null;
  /** Price at every hour of the last 24, oldest first. */
  trend: number[];
  updatedAt: string;
};

export type StockView = {
  id: string;
  symbol: string;
  name: string;
  tokenAddress: string;
  decimals: number;
  /** Shares shown to the user = balance * uiMultiplier / 1e18. Changes with splits and dividends. */
  uiMultiplier: string;
  /** Path on the API, or null when no logo is known. */
  logoPath: string | null;
  featuredRank: number | null;
  /** Where the company is listed, such as `EXCHANGE:TICKER`. Names the stock in price charts. */
  listing: string | null;
  /** Null until a recent price is known. */
  market: StockMarket | null;
  /** Largest purchase in USDC base units, or null while the stock cannot be bought. */
  maxOrder: string | null;
};
