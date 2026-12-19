import type {
  AssetView,
  QuoteView,
  RouteLabel,
  RouteQuote,
  TransactionEventView,
  TransactionView,
} from "@flux/domain";
import type { AssetRow, TransactionEventRow, TransactionRow } from "@flux/db";

// Maps internal rows to API responses. Execution payloads and internal ids never leave the server.
export function toAssetView({ chain, symbol, token_address, decimals }: AssetRow): AssetView {
  return { chain, symbol, tokenAddress: token_address, decimals };
}

export function toQuoteView(id: string, quote: RouteQuote, labels: RouteLabel[] = []): QuoteView {
  return {
    id,
    providerId: quote.providerId,
    sourceChain: quote.sourceChain,
    sourceAsset: quote.sourceAsset,
    destinationChain: quote.destinationChain,
    destinationAsset: quote.destinationAsset,
    inputAmount: quote.inputAmount,
    expectedOutput: quote.expectedOutput,
    minimumOutput: quote.minimumOutput ?? null,
    estimatedFee: quote.estimatedFee ?? null,
    fees: quote.fees ?? [],
    estimatedDurationSeconds: quote.estimatedDurationSeconds ?? null,
    priceImpactBps: quote.priceImpactBps ?? null,
    routeSteps: quote.routeSteps,
    expiresAt: quote.expiresAt ?? null,
    labels,
  };
}

export function toTransactionView(row: TransactionRow): TransactionView {
  return {
    id: row.id,
    quoteId: row.quote_id,
    providerId: row.provider_id,
    status: row.status,
    sender: row.sender,
    recipient: row.recipient,
    sourceTxHash: row.source_tx_hash,
    destinationTxHash: row.destination_tx_hash,
    errorCode: row.error_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toEventView(row: TransactionEventRow): TransactionEventView {
  return { previousStatus: row.previous_status, status: row.new_status, at: row.created_at };
}
