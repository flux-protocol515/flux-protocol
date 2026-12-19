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
  createdAt: string;
  updatedAt: string;
};

export type UnsignedTransactionView = { chain: string; payload: string; payloadHash: string };

export type AssetView = { chain: string; symbol: string; tokenAddress: string; decimals: number };

/** An asset pair the user can transfer; one entry even when several providers serve it. */
export type RouteView = { source: AssetView; destination: AssetView };
