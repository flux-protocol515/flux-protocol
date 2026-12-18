import { describe, expect, it } from "vitest";
import { DEPLOYMENTS } from "@flux/domain";
import { REFUND_WINDOW_SECONDS } from "./constants";
import { createTerms, parsePayload, serializePayload } from "./terms";

const now = new Date("2026-12-18T00:00:00Z");
const minOutput = 4_975_000n;
const { messenger: forwarder, robinhoodMessenger: recipient } = DEPLOYMENTS.testnet.path;

describe("forwarder terms", () => {
  it("sends and refunds only to the recipient, after the refund window", () => {
    const terms = createTerms({ recipient: recipient.toLowerCase(), minOutput, now });
    expect(terms.recipient).toBe(recipient);
    expect(terms.refundRecipient).toBe(recipient);
    expect(terms.refundAfter).toBe(BigInt(now.getTime() / 1000 + REFUND_WINDOW_SECONDS));
    expect(terms.minOutput).toBe(minOutput);
  });

  it("gives every transfer its own id", () => {
    const input = { recipient, minOutput, now };
    expect(createTerms(input).transferId).not.toBe(createTerms(input).transferId);
  });

  it("rejects a recipient that is not an EVM address", () => {
    expect(() => createTerms({ recipient: "0x1234", minOutput, now })).toThrow();
  });

  it("survives being stored as JSON", () => {
    const payload = { forwarder, terms: createTerms({ recipient, minOutput, now }) };
    const stored: unknown = JSON.parse(JSON.stringify(serializePayload(payload)));
    expect(parsePayload(stored)).toEqual(payload);
  });

  it("rejects an incomplete payload", () => {
    expect(() => parsePayload({ forwarder })).toThrow();
  });
});
