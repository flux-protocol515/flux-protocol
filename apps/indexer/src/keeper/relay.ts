import { CCTP_DOMAINS } from "@flux/domain";
import {
  fetchBurnAttestation,
  fetchLastPathSend,
  forwarderFactoryCall,
  messageNonce,
  messageTransmitterV2Abi,
  pathMessengerAbi,
  type StoredCctpPathPayload,
} from "@flux/providers";
import { erc20Abi, isAddressEqual, parseEventLogs, type Hash, type Hex, type Log } from "viem";
import { assertPredicted, sendFactoryCall } from "./factory";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";

async function forwarderBalance(keeper: Keeper, payload: StoredCctpPathPayload): Promise<bigint> {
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
export async function ensureMinted(keeper: Keeper, sourceTxHash: string, payload: StoredCctpPathPayload) {
  await assertPredicted(keeper, forwarderFactoryCall(keeper, "predict", payload.terms), payload.forwarder);
  if ((await forwarderBalance(keeper, payload)) >= payload.terms.minOutput) return true;
  const burn = await fetchBurnAttestation(keeper.deployment.irisApiUrl, CCTP_DOMAINS.sui, sourceTxHash);
  if (burn.state !== "complete") return false;
  if (!(await isReceived(keeper, burn.message))) await receiveMint(keeper, burn.message, burn.attestation);
  return true;
}

export type ForwardResult = { forwardTxHash: Hash; pathReceipt: Hex };

function pathReceiptFrom(keeper: Keeper, payload: StoredCctpPathPayload, logs: Log[]): Hex {
  const sends = parseEventLogs({ abi: pathMessengerAbi, eventName: "CrossChainSendInitiated", logs });
  const send = sends.find(
    ({ address, args }) =>
      isAddressEqual(address, keeper.deployment.path.messenger) &&
      isAddressEqual(args.sender, payload.forwarder),
  );
  if (!send) throw new Error("Forward transaction has no PATH send");
  return send.args.receipt;
}

async function forwardResult(
  keeper: Keeper,
  payload: StoredCctpPathPayload,
  hash: Hash,
): Promise<ForwardResult> {
  const { logs } = await keeper.parentChain.getTransactionReceipt({ hash });
  return { forwardTxHash: hash, pathReceipt: pathReceiptFrom(keeper, payload, logs) };
}

/**
 * Forwarding is open to anyone, and the keeper may stop between sending and recording it.
 * Finding the earlier send lets the transfer continue instead of getting stuck. The forwarder's
 * balance is no proof either way, because anyone can send it a little USDC afterwards.
 */
async function findEarlierForward(
  keeper: Keeper,
  payload: StoredCctpPathPayload,
): Promise<ForwardResult | null> {
  if (!(await keeper.parentChain.getCode({ address: payload.forwarder }))) return null;
  const hash = await fetchLastPathSend(keeper.deployment.path.apiUrl, payload.forwarder);
  return hash ? forwardResult(keeper, payload, hash) : null;
}

async function forward(keeper: Keeper, payload: StoredCctpPathPayload): Promise<ForwardResult> {
  const call = forwarderFactoryCall(keeper, "deployAndForward", payload.terms);
  const hash = await sendFactoryCall(keeper, call, "deployAndForward");
  return forwardResult(keeper, payload, hash);
}

/**
 * Leg 2 of a transfer: mints the attested burn into the forwarder, swaps it to USDG and sends it
 * through PATH. Returns null while waiting for Circle's attestation.
 */
export async function relayTransfer(
  keeper: Keeper,
  sourceTxHash: string,
  payload: StoredCctpPathPayload,
): Promise<ForwardResult | null> {
  const earlier = await findEarlierForward(keeper, payload);
  if (earlier) return earlier;
  if (!(await ensureMinted(keeper, sourceTxHash, payload))) return null;
  return forward(keeper, payload);
}
