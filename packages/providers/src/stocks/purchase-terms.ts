import { randomUUID } from "node:crypto";
import { getAddress, keccak256, toHex, type Address, type Hex } from "viem";
import { z } from "zod";

/** Everything the receiver address commits to. Changing any field changes the address. */
export type StockPurchaseTerms = {
  stock: Address;
  poolFee: number;
  recipient: Address;
  /** Least stock the swap may return after the keeper fee. */
  minStock: bigint;
  /** Unix seconds after which the USDG may go to the recipient instead. */
  releaseAfter: bigint;
  keeperFee: bigint;
  feeRecipient: Address;
  purchaseId: Hex;
};

/** The factory is stored too, so open purchases still settle after a new factory goes live. */
export type StockPurchase = { factory: Address; receiver: Address; terms: StockPurchaseTerms };

export function createPurchaseTerms(input: Omit<StockPurchaseTerms, "purchaseId">): StockPurchaseTerms {
  return { ...input, purchaseId: keccak256(toHex(randomUUID())) };
}

export function serializePurchase({ factory, receiver, terms }: StockPurchase) {
  return {
    factory,
    receiver,
    terms: {
      ...terms,
      minStock: terms.minStock.toString(),
      releaseAfter: terms.releaseAfter.toString(),
      keeperFee: terms.keeperFee.toString(),
    },
  };
}

const address = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/)
  .transform((value) => getAddress(value));
const uint = z.string().regex(/^\d+$/).transform(BigInt);

const purchaseSchema = z.object({
  factory: address,
  receiver: address,
  terms: z.object({
    stock: address,
    poolFee: z.number().int().positive(),
    recipient: address,
    minStock: uint,
    releaseAfter: uint,
    keeperFee: uint,
    feeRecipient: address,
    purchaseId: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .transform((value) => value as Hex),
  }),
});

const payloadSchema = z.object({ purchase: purchaseSchema.optional() });

/** The purchase that follows the transfer, or null when the transfer ends as plain USDG. */
export function parsePurchase(executionPayload: unknown): StockPurchase | null {
  return payloadSchema.parse(executionPayload).purchase ?? null;
}
