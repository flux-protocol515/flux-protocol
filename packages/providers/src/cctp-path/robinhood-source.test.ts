import { DEPLOYMENTS, PATH_IDS } from "@flux/domain";
import { encodeAbiParameters, encodeEventTopics, getAbiItem, pad, type Address, type Log } from "viem";
import { describe, expect, it } from "vitest";
import { pathMessengerAbi } from "./abi";
import { findPathSend, toSourceStatus } from "./robinhood-source";

const deployment = DEPLOYMENTS.testnet;
const forwarder = deployment.uniswap.quoterV2;
const receipt = "0xad3541e2b067b5d5678f1a68eece6908211c5c46b3ec8b7f087ab02b513d0eee";
const nonce = "0x39047d5aa4211f252cb98a1a6e353b8b";
const event = getAbiItem({ abi: pathMessengerAbi, name: "CrossChainSendInitiated" });

/** A burn log encoded exactly as the PATH messenger emits it. */
function burnLog(destination: Address, overrides: { address?: Address; chainId?: number } = {}): Log {
  const inputs = event.inputs.filter((input) => !input.indexed);
  const values = [
    PATH_IDS.robinhoodChainId,
    1n,
    overrides.chainId ?? PATH_IDS.ethereumChainId,
    pad(destination, { size: 32 }),
    PATH_IDS.usdgAssetDomain,
    5_000_000n,
    0,
    0n,
    nonce,
  ] as const;
  return {
    address: overrides.address ?? deployment.path.robinhoodMessenger,
    topics: encodeEventTopics({
      abi: [event],
      args: { sender: deployment.robinhood.usdg, receipt },
    }) as Log["topics"],
    data: encodeAbiParameters(inputs, values),
    blockHash: null,
    blockNumber: null,
    logIndex: null,
    transactionHash: null,
    transactionIndex: null,
    removed: false,
  };
}

describe("findPathSend", () => {
  it("reads the burn addressed to the forwarder", () => {
    expect(findPathSend(deployment, [burnLog(forwarder)], forwarder)).toEqual({
      receipt,
      nonce,
      amount: 5_000_000n,
    });
  });

  it("ignores burns for another forwarder, chain or contract", () => {
    const other = deployment.parentChainUsdc;
    const logs = [
      burnLog(other),
      burnLog(forwarder, { chainId: PATH_IDS.robinhoodChainId }),
      burnLog(forwarder, { address: other }),
    ];
    expect(findPathSend(deployment, logs, forwarder)).toBeNull();
  });
});

describe("toSourceStatus", () => {
  it("waits for a transaction that is not mined yet", () => {
    expect(toSourceStatus(deployment, null)).toBe("SOURCE_SUBMITTED");
  });

  it("hands a burned transfer to the keeper", () => {
    const mined = { status: "success", logs: [burnLog(forwarder)] } as const;
    expect(toSourceStatus(deployment, { ...mined, logs: [...mined.logs] })).toBe("PROVIDER_PROCESSING");
  });

  it("fails a transaction that reverted or burned nothing", () => {
    expect(toSourceStatus(deployment, { status: "reverted", logs: [] })).toBe("SOURCE_FAILED");
    expect(toSourceStatus(deployment, { status: "success", logs: [] })).toBe("SOURCE_FAILED");
  });
});
