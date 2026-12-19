import { randomUUID } from "node:crypto";
import { getAddress, keccak256, toHex, type Address, type Hex } from "viem";
import { z } from "zod";
import { REFUND_WINDOW_SECONDS } from "./constants";

/** Everything the forwarder address commits to. Changing any field changes the address. */
export type ForwarderTerms = {
  recipient: Address;
  refundRecipient: Address;
  refundAfter: bigint;
  /** Least USDG the swap may return after the keeper fee, before the PATH delivery fee. */
  minOutput: bigint;
  /** Fixed here, so nobody can raise it once the user has accepted the quote. */
  keeperFee: bigint;
  feeRecipient: Address;
  transferId: Hex;
};

/** Terms of transfers quoted before the keeper fee existed. */
export type LegacyForwarderTerms = Omit<ForwarderTerms, "keeperFee" | "feeRecipient">;

/** What a quote carries so the build step and the keeper use the exact same forwarder. */
export type CctpPathPayload = { forwarder: Address; terms: ForwarderTerms };

/** A stored payload, which may be older than the keeper fee. */
export type StoredCctpPathPayload = { forwarder: Address; terms: ForwarderTerms | LegacyForwarderTerms };

export type TermsInput = Pick<ForwarderTerms, "minOutput" | "keeperFee" | "feeRecipient"> & {
  recipient: string;
  /** Defaults to the recipient. A purchase differs: its recipient is a contract without a refund path. */
  refundRecipient?: string;
  now: Date;
};

/**
 * The recipient's EVM address is also theirs on the parent chain, so it doubles as the
 * refund address: the user still needs only their Sui wallet to start a transfer.
 */
export function createTerms(input: TermsInput): ForwarderTerms {
  const { recipient, refundRecipient = recipient, now, ...amounts } = input;
  return {
    recipient: getAddress(recipient),
    refundRecipient: getAddress(refundRecipient),
    refundAfter: BigInt(Math.floor(now.getTime() / 1000) + REFUND_WINDOW_SECONDS),
    ...amounts,
    transferId: keccak256(toHex(randomUUID())),
  };
}

export function serializePayload({ forwarder, terms }: CctpPathPayload) {
  return {
    forwarder,
    terms: {
      ...terms,
      refundAfter: terms.refundAfter.toString(),
      minOutput: terms.minOutput.toString(),
      keeperFee: terms.keeperFee.toString(),
    },
  };
}

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);
const address = hex.length(42).transform((value) => getAddress(value));

const uint = z.string().regex(/^\d+$/).transform(BigInt);

const legacyTermsSchema = z.object({
  recipient: address,
  refundRecipient: address,
  refundAfter: uint,
  minOutput: uint,
  transferId: hex.length(66).transform((value) => value as Hex),
});

const termsSchema = legacyTermsSchema.extend({ keeperFee: uint, feeRecipient: address });

/** Strict, so terms with only half of the fee fields are rejected instead of read as old ones. */
const payloadSchema = z.object({
  forwarder: address,
  terms: z.union([termsSchema, legacyTermsSchema.strict()]),
});

export function parsePayload(value: unknown): StoredCctpPathPayload {
  return payloadSchema.parse(value);
}
