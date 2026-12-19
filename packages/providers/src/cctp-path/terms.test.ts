import { describe, expect, it } from "vitest";
import { DEPLOYMENTS } from "@flux/domain";
import { REFUND_WINDOW_SECONDS } from "./constants";
import { createTerms, parsePayload, serializePayload } from "./terms";

const now = new Date("2026-12-18T00:00:00Z");
const minOutput = 4_975_000n;
const keeperFee = 700_000n;
const { messenger: forwarder, robinhoodMessenger: recipient } = DEPLOYMENTS.testnet.path;
const feeRecipient = DEPLOYMENTS.testnet.uniswap.quoterV2;
const fees = { minOutput, keeperFee, feeRecipient };

describe("forwarder terms", () => {
  it("sends and refunds only to the recipient, after the refund window", () => {
    const terms = createTerms({ recipient: recipient.toLowerCase(), ...fees, now });
    expect(terms.recipient).toBe(recipient);
    expect(terms.refundRecipient).toBe(recipient);
    expect(terms.refundAfter).toBe(BigInt(now.getTime() / 1000 + REFUND_WINDOW_SECONDS));
    expect(terms).toMatchObject(fees);
  });

  it("gives every transfer its own id", () => {
    const input = { recipient, ...fees, now };
    expect(createTerms(input).transferId).not.toBe(createTerms(input).transferId);
  });

  it("rejects a recipient that is not an EVM address", () => {
    expect(() => createTerms({ recipient: "0x1234", ...fees, now })).toThrow();
  });

  it("survives being stored as JSON", () => {
    const payload = { forwarder, terms: createTerms({ recipient, ...fees, now }) };
    const stored: unknown = JSON.parse(JSON.stringify(serializePayload(payload)));
    expect(parsePayload(stored)).toEqual(payload);
  });

  it("still reads terms from before the keeper fee, but not half a fee", () => {
    const { terms } = serializePayload({ forwarder, terms: createTerms({ recipient, ...fees, now }) });
    const { recipient: to, refundRecipient, refundAfter, transferId } = terms;
    const legacy = { recipient: to, refundRecipient, refundAfter, minOutput: terms.minOutput, transferId };
    expect(parsePayload({ forwarder, terms: legacy }).terms).not.toHaveProperty("keeperFee");
    expect(() => parsePayload({ forwarder, terms: { ...legacy, keeperFee: "1" } })).toThrow();
  });

  it("rejects an incomplete payload", () => {
    expect(() => parsePayload({ forwarder })).toThrow();
  });
});
