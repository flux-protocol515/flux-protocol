import type {
  AssetView,
  QuoteView,
  RouteLabel,
  RouteQuote,
  StockMarket,
  StockView,
  TransactionEventView,
  TransactionView,
} from "@flux/domain";
import type { AssetRow, StockRow, TransactionEventRow, TransactionRow } from "@flux/db";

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
    referencePriceUsd: quote.referencePriceUsd ?? null,
    routeSteps: quote.routeSteps,
    expiresAt: quote.expiresAt ?? null,
    labels,
  };
}

export function toTransactionView(row: TransactionRow, sourceAsset: string | null = null): TransactionView {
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
    sourceAsset,
    destinationAsset: row.destination_asset,
    settledAsset: row.settled_asset,
    settledAmount: row.settled_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toEventView(row: TransactionEventRow): TransactionEventView {
  return { previousStatus: row.previous_status, status: row.new_status, at: row.created_at };
}

/** An old price would mislead, so it is left out once the price job has been silent for this long. */
const MARKET_MAX_AGE_MS = 15 * 60_000;

function toStockMarket(row: StockRow): StockMarket | null {
  if (row.market_price === null || !row.market_at) return null;
  if (Date.now() - Date.parse(row.market_at) > MARKET_MAX_AGE_MS) return null;
  return {
    price: row.market_price,
    isHalted: row.market_is_halted,
    changePercent: row.market_change_percent,
    trend: row.market_trend ?? [],
    updatedAt: row.market_at,
  };
}

export function toStockView(row: StockRow, maxOrder: bigint | null): StockView {
  return {
    id: row.id,
    symbol: row.symbol,
    name: row.name,
    tokenAddress: row.token_address,
    decimals: row.decimals,
    uiMultiplier: row.ui_multiplier,
    logoPath: row.logo_path ? `/api/v1/rwa/assets/${row.id}/logo` : null,
    featuredRank: row.featured_rank,
    listing: row.admin_listing ?? row.listing,
    market: toStockMarket(row),
    maxOrder: maxOrder?.toString() ?? null,
  };
}
