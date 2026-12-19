import type { QuotesRepository } from "@flux/db";
import {
  isReverseExecutionPayload,
  parsePayload,
  parsePurchase,
  parseReversePayload,
  type StockPurchase,
  type StoredCctpPathPayload,
  type StoredReversePayload,
} from "@flux/providers";

async function readExecutionPayload(quotes: QuotesRepository, quoteId: string): Promise<unknown> {
  const quote = await quotes.findById(quoteId);
  const route: unknown = quote?.route_payload;
  if (!route || typeof route !== "object" || !("executionPayload" in route))
    throw new Error("Quote has no execution payload");
  return route.executionPayload;
}

export async function isReverseQuote(quotes: QuotesRepository, quoteId: string): Promise<boolean> {
  return isReverseExecutionPayload(await readExecutionPayload(quotes, quoteId));
}

/** Reads the forwarder terms that were fixed when the user accepted the quote. */
export async function loadPayload(quotes: QuotesRepository, quoteId: string): Promise<StoredCctpPathPayload> {
  return parsePayload(await readExecutionPayload(quotes, quoteId));
}

export async function loadReversePayload(
  quotes: QuotesRepository,
  quoteId: string,
): Promise<StoredReversePayload> {
  return parseReversePayload(await readExecutionPayload(quotes, quoteId));
}

/** The stock purchase that ends this transfer, or null for a plain USDG transfer. */
export async function loadPurchase(quotes: QuotesRepository, quoteId: string): Promise<StockPurchase | null> {
  return parsePurchase(await readExecutionPayload(quotes, quoteId));
}
