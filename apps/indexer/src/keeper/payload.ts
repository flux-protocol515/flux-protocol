import type { QuotesRepository } from "@flux/db";
import { parsePayload, type CctpPathPayload } from "@flux/providers";

/** Reads the forwarder terms that were fixed when the user accepted the quote. */
export async function loadPayload(quotes: QuotesRepository, quoteId: string): Promise<CctpPathPayload> {
  const quote = await quotes.findById(quoteId);
  const route: unknown = quote?.route_payload;
  if (!route || typeof route !== "object" || !("executionPayload" in route))
    throw new Error("Quote has no execution payload");
  return parsePayload(route.executionPayload);
}
