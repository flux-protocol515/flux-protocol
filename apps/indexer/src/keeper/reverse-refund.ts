import { forwarderAbi } from "@flux/providers";
import type { Logger } from "pino";
import type { Hash } from "viem";
import { sendFactoryCall } from "./factory";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";
import { deliverToParentChain, type ReverseTransfer, type Undelivered } from "./reverse-delivery";
import {
  assertForwarderMatches,
  findForwarderOutcome,
  reverseFactoryCall,
  usdgBalance,
} from "./reverse-forwarder";

export type ReverseRefund = Undelivered | { state: "refunded"; refundTxHash: Hash };

async function sendRefund(keeper: Keeper, { payload }: ReverseTransfer): Promise<Hash> {
  await sendFactoryCall(keeper, reverseFactoryCall(keeper, "deploy", payload), "deploy");
  const refundHash = await keeper.wallet.writeContract({
    address: payload.forwarder,
    abi: forwarderAbi,
    functionName: "refund",
  });
  return waitForSuccess(keeper, refundHash, "refund");
}

/**
 * Returns the USDG to the sender's own address on the parent chain. Only possible after
 * `refundAfter`. A transfer that turns out to be forwarded already goes to an operator.
 */
export async function refundReverseTransfer(
  keeper: Keeper,
  transfer: ReverseTransfer,
  logger: Logger,
): Promise<ReverseRefund> {
  await assertForwarderMatches(keeper, transfer.payload);
  const delivery = await deliverToParentChain(keeper, transfer, logger);
  if (delivery.state !== "delivered") return delivery;
  const outcome = await findForwarderOutcome(keeper, transfer, delivery.amount);
  if (outcome?.event === "Forwarded") return { state: "failed", code: "ALREADY_FORWARDED" };
  if (outcome) return { state: "refunded", refundTxHash: outcome.txHash };
  if ((await usdgBalance(keeper, transfer.payload.forwarder)) < delivery.amount) return { state: "waiting" };
  return { state: "refunded", refundTxHash: await sendRefund(keeper, transfer) };
}
