import type { QuotesRepository } from "@flux/db";
import { isReverseExecutionPayload, parsePayload, type CctpPathPayload } from "@flux/providers";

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
export async function loadPayload(quotes: QuotesRepository, quoteId: string): Promise<CctpPathPayload> {
  return parsePayload(await readExecutionPayload(quotes, quoteId));
}
