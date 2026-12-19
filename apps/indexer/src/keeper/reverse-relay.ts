import type { Logger } from "pino";
import type { Hash } from "viem";
import type { Keeper } from "./keeper";
import { deliverToParentChain, type ReverseTransfer, type Undelivered } from "./reverse-delivery";
import {
  assertForwarderMatches,
  deployAndForward,
  findForwarderOutcome,
  usdgBalance,
} from "./reverse-forwarder";

export type ReverseRelay =
  Undelivered | { state: "forwarded"; forwardTxHash: Hash } | { state: "refunded"; refundTxHash: Hash };

/**
 * Legs 1 and 2 of a Robinhood to Sui transfer: mint the USDG on the parent chain, swap it to USDC
 * and burn it to Sui. Safe to repeat: every step first checks the chain for what is already done.
 */
export async function relayReverseTransfer(
  keeper: Keeper,
  transfer: ReverseTransfer,
  logger: Logger,
): Promise<ReverseRelay> {
  const { payload } = transfer;
  await assertForwarderMatches(keeper, payload);
  const delivery = await deliverToParentChain(keeper, transfer, logger);
  if (delivery.state !== "delivered") return delivery;
  if ((await usdgBalance(keeper, payload.forwarder)) >= delivery.amount)
    return { state: "forwarded", forwardTxHash: await deployAndForward(keeper, payload) };
  const outcome = await findForwarderOutcome(keeper, transfer, delivery.amount);
  if (!outcome) return { state: "waiting" };
  return outcome.event === "Forwarded"
    ? { state: "forwarded", forwardTxHash: outcome.txHash }
    : { state: "refunded", refundTxHash: outcome.txHash };
}
