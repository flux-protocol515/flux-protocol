import { z } from "zod";
import { CHAIN_IDS, ERROR_CODES, type RouteQuote } from "@flux/domain";
import type { QuoteRow } from "@flux/db";
import { AppError } from "../errors";
import { hashPayload } from "../lib/payload-hash";

// Stored quotes are re-validated before use, so a corrupted or edited row can never reach signing.
const chainId = z.enum(CHAIN_IDS);
const routeQuoteSchema = z.object({
  quoteId: z.string(),
  providerId: z.string(),
  sourceChain: chainId,
  sourceAsset: z.string(),
  destinationChain: chainId,
  destinationAsset: z.string(),
  inputAmount: z.string(),
  expectedOutput: z.string(),
  minimumOutput: z.string().optional(),
  estimatedFee: z.string().optional(),
  fees: z.array(z.object({ type: z.enum(["network", "delivery"]), amount: z.string() })).optional(),
  estimatedDurationSeconds: z.number().optional(),
  priceImpactBps: z.number().optional(),
  expiresAt: z.string().optional(),
  routeSteps: z.array(
    z.object({
      chain: z.string(),
      action: z.string(),
      provider: z.string().optional(),
      fromAsset: z.string().optional(),
      toAsset: z.string().optional(),
    }),
  ),
  executionPayload: z.unknown(),
});

function payloadMismatch(): AppError {
  return new AppError(ERROR_CODES.PAYLOAD_MISMATCH, "Stored quote failed integrity check", 409);
}

/** Returns the quote exactly as approved, or throws if the stored payload changed or is malformed. */
export function readStoredQuote(row: QuoteRow): RouteQuote {
  if (hashPayload(row.route_payload) !== row.payload_hash) throw payloadMismatch();
  const parsed = routeQuoteSchema.safeParse(row.route_payload);
  if (!parsed.success || parsed.data.providerId !== row.provider_id) throw payloadMismatch();
  return parsed.data;
}
