import {
  fetchPathAttestation,
  findPathSend,
  pathMessengerAbi,
  type PathMint,
  type PathSend,
  type StoredReversePayload,
} from "@flux/providers";
import type { Logger } from "pino";
import type { Hash } from "viem";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";
import { MINT_DEADLINE_ALERT_MS } from "./timeouts";

/** What the reverse steps need to know about one transfer. */
export type ReverseTransfer = { sourceTxHash: string; createdAt: string; payload: StoredReversePayload };

export type Undelivered = { state: "waiting" } | { state: "failed"; code: string };
/** `amount` is the USDG this transfer brought; anything below it in the forwarder is dust. */
export type Delivery = Undelivered | { state: "delivered"; amount: bigint };

async function loadPathSend(keeper: Keeper, transfer: ReverseTransfer): Promise<PathSend | null> {
  const { logs } = await keeper.robinhood.getTransactionReceipt({ hash: transfer.sourceTxHash as Hash });
  return findPathSend(keeper.deployment, logs, transfer.payload.forwarder);
}

/** The messenger on the parent chain decides, because the API lags behind and anyone may mint. */
async function isMinted(keeper: Keeper, send: PathSend): Promise<boolean> {
  return keeper.parentChain.readContract({
    address: keeper.deployment.path.messenger,
    abi: pathMessengerAbi,
    functionName: "usedNonces",
    args: [send.nonce],
  });
}

export function isDeadlineNear(expiresAt: bigint, now: Date = new Date()): boolean {
  return Number(expiresAt) * 1000 - now.getTime() <= MINT_DEADLINE_ALERT_MS;
}

function alertWhenDeadlineNear(mint: PathMint, send: PathSend, logger: Logger) {
  if (!isDeadlineNear(mint.expiresAt)) return;
  const expiresAt = new Date(Number(mint.expiresAt) * 1000).toISOString();
  logger.error(
    { alert: "PATH_MINT_DEADLINE", pathReceipt: send.receipt, expiresAt },
    "USDG mint is still open close to its deadline; funds are lost to the user when it passes",
  );
}

async function completeSend(keeper: Keeper, mint: PathMint): Promise<Hash> {
  const hash = await keeper.wallet.writeContract({
    address: keeper.deployment.path.messenger,
    abi: pathMessengerAbi,
    functionName: "completeSend",
    args: [
      mint.witnessPayload,
      mint.witnessSignature,
      mint.authorizerSignature,
      mint.mintAmount,
      mint.expiresAt,
    ],
  });
  return waitForSuccess(keeper, hash, "completeSend");
}

/**
 * Makes sure the USDG burned on Robinhood Chain is minted into the forwarder. The mint is sent as
 * soon as Paxos signs it and repeated on every run until it lands, whatever made it fail.
 */
export async function deliverToParentChain(
  keeper: Keeper,
  transfer: ReverseTransfer,
  logger: Logger,
): Promise<Delivery> {
  const send = await loadPathSend(keeper, transfer);
  if (!send) return { state: "failed", code: "SOURCE_MISMATCH" };
  if (await isMinted(keeper, send)) return { state: "delivered", amount: send.amount };
  const attestation = await fetchPathAttestation(keeper.deployment.path.apiUrl, send.receipt);
  if (attestation.transfer.state === "failed")
    return { state: "failed", code: `PATH_${attestation.transfer.code}` };
  if (!attestation.mint) return { state: "waiting" };
  alertWhenDeadlineNear(attestation.mint, send, logger);
  const mintTxHash = await completeSend(keeper, attestation.mint);
  logger.info({ mintTxHash, pathReceipt: send.receipt }, "USDG minted on the parent chain");
  return { state: "delivered", amount: send.amount };
}
