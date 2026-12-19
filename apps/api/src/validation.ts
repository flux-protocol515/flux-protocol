import { z } from "zod";
import { CHAIN_IDS, ERROR_CODES, isAddressForChain, isPositiveBaseUnitAmount } from "@flux/domain";
import { AppError } from "./errors";

// Every request input goes through parseInput with one of these schemas.
const chainId = z.enum(CHAIN_IDS);
const assetId = z.string().trim().min(1).max(200);
const baseUnitAmount = z
  .string()
  .refine(isPositiveBaseUnitAmount, "Must be a positive integer in base units");

export const quoteRequestSchema = z
  .object({
    sourceChain: chainId,
    sourceAsset: assetId,
    destinationChain: chainId,
    destinationAsset: assetId,
    amount: baseUnitAmount,
    sender: z.string().trim(),
    recipient: z.string().trim(),
    slippageBps: z.number().int().min(0).max(1_000).optional(),
  })
  .refine((body) => body.sourceChain !== body.destinationChain, {
    message: "Source and destination chains must differ",
    path: ["destinationChain"],
  })
  .refine((body) => isAddressForChain(body.sourceChain, body.sender), {
    message: "Sender is not a valid address on the source chain",
    path: ["sender"],
  })
  .refine((body) => isAddressForChain(body.destinationChain, body.recipient), {
    message: "Recipient is not a valid address on the destination chain",
    path: ["recipient"],
  });

/**
 * Zero, precompiles, and the two low addresses that the swap router reads as "caller" and "router".
 * Nobody holds their keys, so anything sent there is lost.
 */
const RESERVED_BELOW = 0x10000n;

const isReservedAddress = (value: string) =>
  isAddressForChain("robinhood", value) && BigInt(value) < RESERVED_BELOW;

export const stockQuoteRequestSchema = z.object({
  assetId: z.uuid(),
  amount: baseUnitAmount,
  sender: z
    .string()
    .trim()
    .refine((value) => isAddressForChain("sui", value), "Sender is not a valid Sui address"),
  recipient: z
    .string()
    .trim()
    .refine((value) => isAddressForChain("robinhood", value), "Recipient is not a valid EVM address")
    .refine((value) => !isReservedAddress(value), "Recipient is a reserved address"),
  slippageBps: z.number().int().min(10).max(500).optional(),
});

export const stockSellQuoteRequestSchema = z.object({
  assetId: z.uuid(),
  amount: baseUnitAmount,
  sender: z
    .string()
    .trim()
    .refine((value) => isAddressForChain("robinhood", value), "Sender is not a valid EVM address"),
  recipient: z
    .string()
    .trim()
    .refine((value) => isAddressForChain("sui", value), "Recipient is not a valid Sui address"),
  slippageBps: z.number().int().min(10).max(500).optional(),
});

export const idParamsSchema = z.object({ id: z.uuid() });

export const createTransactionSchema = z.object({ quoteId: z.uuid() });

// Sui transaction digests (base58) or EVM transaction hashes (0x + 64 hex).
export const submitSourceSchema = z.object({
  sourceTxHash: z
    .string()
    .regex(
      /^([1-9A-HJ-NP-Za-km-z]{32,44}|0x[0-9a-fA-F]{64})$/,
      "Must be a Sui transaction digest or EVM transaction hash",
    ),
});

export const idempotencyHeadersSchema = z.object({
  "idempotency-key": z
    .string()
    .min(16, "Idempotency-Key must be at least 16 characters")
    .max(128)
    .regex(/^[A-Za-z0-9_-]+$/, "Idempotency-Key may only contain letters, digits, - and _"),
});

export const listTransactionsQuerySchema = z.object({
  sender: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/** Parses untrusted input or throws a 400 with the first problem, never echoing the input back. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
  throw new AppError(ERROR_CODES.VALIDATION_FAILED, `${where}${issue?.message ?? "Invalid input"}`, 400);
}
