import { randomUUID } from "node:crypto";
import { getAddress, keccak256, toHex, type Address, type Hex } from "viem";
import { z } from "zod";
import { REFUND_WINDOW_SECONDS } from "./constants";

/** Everything the forwarder address commits to. Changing any field changes the address. */
export type ForwarderTerms = {
  recipient: Address;
  refundRecipient: Address;
  refundAfter: bigint;
  /** Least USDG the swap may return, before the PATH delivery fee. */
  minOutput: bigint;
  transferId: Hex;
};

/** What a quote carries so the build step and the keeper use the exact same forwarder. */
export type CctpPathPayload = { forwarder: Address; terms: ForwarderTerms };

export type TermsInput = { recipient: string; minOutput: bigint; now: Date };

/**
 * The recipient's EVM address is also theirs on the parent chain, so it doubles as the
 * refund address: the user still needs only their Sui wallet to start a transfer.
 */
export function createTerms({ recipient, minOutput, now }: TermsInput): ForwarderTerms {
  const address = getAddress(recipient);
  return {
    recipient: address,
    refundRecipient: address,
    refundAfter: BigInt(Math.floor(now.getTime() / 1000) + REFUND_WINDOW_SECONDS),
    minOutput,
    transferId: keccak256(toHex(randomUUID())),
  };
}

export function serializePayload({ forwarder, terms }: CctpPathPayload) {
  return {
    forwarder,
    terms: { ...terms, refundAfter: terms.refundAfter.toString(), minOutput: terms.minOutput.toString() },
  };
}

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);
const address = hex.length(42).transform((value) => getAddress(value));

const uint = z.string().regex(/^\d+$/).transform(BigInt);

const payloadSchema = z.object({
  forwarder: address,
  terms: z.object({
    recipient: address,
    refundRecipient: address,
    refundAfter: uint,
    minOutput: uint,
    transferId: hex.length(66).transform((value) => value as Hex),
  }),
});

export function parsePayload(value: unknown): CctpPathPayload {
  return payloadSchema.parse(value);
}
