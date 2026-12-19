import { DEPLOYMENTS } from "@flux/domain";
import { describe, expect, it } from "vitest";
import {
  isReverseExecutionPayload,
  parseReversePayload,
  serializeReversePayload,
  type ReversePayload,
} from "./reverse";

const { path, uniswap, parentChainUsdc } = DEPLOYMENTS.testnet;
const payload: ReversePayload = {
  direction: "reverse",
  forwarder: path.messenger,
  terms: {
    suiRecipient: `0x${"ab".repeat(32)}`,
    refundRecipient: parentChainUsdc,
    refundAfter: 1_797_688_985n,
    minOutput: 4_275_000n,
    keeperFee: 700_000n,
    feeRecipient: uniswap.quoterV2,
    transferId: `0x${"cd".repeat(32)}`,
  },
};

describe("reverse payload", () => {
  it("survives being stored as JSON", () => {
    const stored: unknown = JSON.parse(JSON.stringify(serializeReversePayload(payload)));
    expect(isReverseExecutionPayload(stored)).toBe(true);
    expect(parseReversePayload(stored)).toEqual(payload);
  });

  it("still reads terms from before the keeper fee, but not half a fee", () => {
    const stored = serializeReversePayload(payload);
    const { suiRecipient, refundRecipient, refundAfter, minOutput, transferId } = stored.terms;
    const legacy = { suiRecipient, refundRecipient, refundAfter, minOutput, transferId };
    expect(parseReversePayload({ ...stored, terms: legacy }).terms).not.toHaveProperty("keeperFee");
    expect(() => parseReversePayload({ ...stored, terms: { ...legacy, keeperFee: "1" } })).toThrow();
  });

  it("recognises the direction even when the terms are damaged", () => {
    expect(isReverseExecutionPayload({ direction: "reverse", terms: {} })).toBe(true);
    expect(isReverseExecutionPayload({ forwarder: payload.forwarder, terms: payload.terms })).toBe(false);
  });
});
