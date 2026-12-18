import { CCTP_DOMAINS } from "@flux/domain";
import {
  fetchBurnAttestation,
  fetchLastPathSend,
  forwarderFactoryAbi,
  messageTransmitterV2Abi,
  pathMessengerAbi,
  type CctpPathPayload,
} from "@flux/providers";
import { erc20Abi, isAddressEqual, parseEventLogs, slice, type Hash, type Hex, type Log } from "viem";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";

/** Refuses to act unless the stored forwarder is exactly the one its terms derive. */
async function assertForwarderMatchesTerms(keeper: Keeper, payload: CctpPathPayload): Promise<void> {
  const predicted = await keeper.parentChain.readContract({
    address: keeper.forwarderFactory,
    abi: forwarderFactoryAbi,
    functionName: "predict",
    args: [payload.terms],
  });
  if (!isAddressEqual(predicted, payload.forwarder)) throw new Error("Forwarder does not match its terms");
}

async function forwarderBalance(keeper: Keeper, payload: CctpPathPayload): Promise<bigint> {
  return keeper.parentChain.readContract({
    address: keeper.deployment.parentChainUsdc,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [payload.forwarder],
  });
}

async function receiveMint(keeper: Keeper, message: Hex, attestation: Hex): Promise<Hash> {
  const hash = await keeper.wallet.writeContract({
    address: keeper.deployment.cctpParentChain.messageTransmitterV2,
    abi: messageTransmitterV2Abi,
    functionName: "receiveMessage",
    args: [message, attestation],
  });
  return waitForSuccess(keeper, hash, "receiveMessage");
}

/** Position of the 32-byte nonce in a CCTP V2 message: after version and both domains. */
const NONCE_START = 12;

export function messageNonce(message: Hex): Hex {
  return slice(message, NONCE_START, NONCE_START + 32);
}

async function isReceived(keeper: Keeper, message: Hex): Promise<boolean> {
  const used = await keeper.parentChain.readContract({
    address: keeper.deployment.cctpParentChain.messageTransmitterV2,
    abi: messageTransmitterV2Abi,
    functionName: "usedNonces",
    args: [messageNonce(message)],
  });
  return used !== 0n;
}

/**
 * Makes sure the burned USDC sits in the forwarder. False while Circle has not attested the burn.
 * A small balance proves nothing: anyone can send the forwarder dust, so Circle's record decides.
 */
export async function ensureMinted(keeper: Keeper, sourceTxHash: string, payload: CctpPathPayload) {
  await assertForwarderMatchesTerms(keeper, payload);
  if ((await forwarderBalance(keeper, payload)) >= payload.terms.minOutput) return true;
  const burn = await fetchBurnAttestation(keeper.deployment.irisApiUrl, CCTP_DOMAINS.sui, sourceTxHash);
  if (burn.state !== "complete") return false;
  if (!(await isReceived(keeper, burn.message))) await receiveMint(keeper, burn.message, burn.attestation);
  return true;
}

export type ForwardResult = { forwardTxHash: Hash; pathReceipt: Hex };

function pathReceiptFrom(keeper: Keeper, payload: CctpPathPayload, logs: Log[]): Hex {
  const sends = parseEventLogs({ abi: pathMessengerAbi, eventName: "CrossChainSendInitiated", logs });
  const send = sends.find(
    ({ address, args }) =>
      isAddressEqual(address, keeper.deployment.path.messenger) &&
      isAddressEqual(args.sender, payload.forwarder),
  );
  if (!send) throw new Error("Forward transaction has no PATH send");
  return send.args.receipt;
}

async function forwardResult(keeper: Keeper, payload: CctpPathPayload, hash: Hash): Promise<ForwardResult> {
  const { logs } = await keeper.parentChain.getTransactionReceipt({ hash });
  return { forwardTxHash: hash, pathReceipt: pathReceiptFrom(keeper, payload, logs) };
}

/**
 * Forwarding is open to anyone, and the keeper may stop between sending and recording it.
 * Finding the earlier send lets the transfer continue instead of getting stuck. The forwarder's
 * balance is no proof either way, because anyone can send it a little USDC afterwards.
 */
async function findEarlierForward(keeper: Keeper, payload: CctpPathPayload): Promise<ForwardResult | null> {
  if (!(await keeper.parentChain.getCode({ address: payload.forwarder }))) return null;
  const hash = await fetchLastPathSend(keeper.deployment.path.apiUrl, payload.forwarder);
  return hash ? forwardResult(keeper, payload, hash) : null;
}

async function forward(keeper: Keeper, payload: CctpPathPayload): Promise<ForwardResult> {
  const hash = await keeper.wallet.writeContract({
    address: keeper.forwarderFactory,
    abi: forwarderFactoryAbi,
    functionName: "deployAndForward",
    args: [payload.terms],
  });
  await waitForSuccess(keeper, hash, "deployAndForward");
  return forwardResult(keeper, payload, hash);
}

/**
 * Leg 2 of a transfer: mints the attested burn into the forwarder, swaps it to USDG and sends it
 * through PATH. Returns null while waiting for Circle's attestation.
 */
export async function relayTransfer(
  keeper: Keeper,
  sourceTxHash: string,
  payload: CctpPathPayload,
): Promise<ForwardResult | null> {
  const earlier = await findEarlierForward(keeper, payload);
  if (earlier) return earlier;
  if (!(await ensureMinted(keeper, sourceTxHash, payload))) return null;
  return forward(keeper, payload);
}
