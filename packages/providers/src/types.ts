import type { ChainId, QuoteRequest, RouteQuote, TransactionStatus } from "@flux/domain";

// Provider adapter contract. Provider-specific APIs and payloads
// stay encapsulated inside each adapter.
export type CapabilityAsset = { chain: ChainId; symbol: string; tokenAddress: string; decimals: number };

export type ProviderCapabilities = {
  providerId: string;
  providerName: string;
  routes: { source: CapabilityAsset; destination: CapabilityAsset }[];
  supportsRefund: boolean;
};

export type UnsignedTransaction = {
  chain: ChainId;
  // Ready-to-sign transaction in the format the wallet expects (e.g. Sui bytes in base64).
  payload: string;
  payloadHash: string;
};

export type NormalizedTransactionStatus = {
  status: TransactionStatus;
  sourceTxHash?: string;
  destinationTxHash?: string;
  errorCode?: string;
  raw: unknown;
};

export interface CrossChainProvider {
  readonly id: string;
  getCapabilities(): Promise<ProviderCapabilities>;
  getQuote(request: QuoteRequest): Promise<RouteQuote[]>;
  buildSourceTransaction(quote: RouteQuote, userAddress: string): Promise<UnsignedTransaction>;
  getTransactionStatus(providerTransactionId: string): Promise<NormalizedTransactionStatus>;
}
