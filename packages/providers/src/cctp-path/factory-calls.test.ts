import { DEPLOYMENTS } from "@flux/domain";
import { describe, expect, it } from "vitest";
import { forwarderFactoryCall, reverseForwarderFactoryCall } from "./factory-calls";
import { LEGACY_FACTORIES } from "./legacy-factories";

const { path, uniswap, parentChainUsdc } = DEPLOYMENTS.testnet;
const legacyFactories = LEGACY_FACTORIES.testnet;
const factories = { legacyFactories, forwarderFactory: path.messenger };
const common = {
  refundRecipient: parentChainUsdc,
  refundAfter: 1_797_688_985n,
  minOutput: 4_275_000n,
  transferId: `0x${"cd".repeat(32)}`,
} as const;
const fee = { keeperFee: 700_000n, feeRecipient: uniswap.quoterV2 };
const forward = { recipient: parentChainUsdc, ...common };
const reverse = { suiRecipient: `0x${"ab".repeat(32)}`, ...common } as const;

describe("factory calls", () => {
  it("uses the current factory for terms with a keeper fee", () => {
    expect(forwarderFactoryCall(factories, "deploy", { ...forward, ...fee }).to).toBe(path.messenger);
    expect(reverseForwarderFactoryCall(factories, "deploy", { ...reverse, ...fee }).to).toBe(path.messenger);
  });

  it("sends older terms to the factory they were quoted with", () => {
    expect(forwarderFactoryCall(factories, "deploy", forward).to).toBe(legacyFactories.forwarder);
    expect(reverseForwarderFactoryCall(factories, "deploy", reverse).to).toBe(
      legacyFactories.reverseForwarder,
    );
  });
});
