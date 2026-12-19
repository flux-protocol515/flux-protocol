import { PATH_IDS, type QuoteRequest, type RouteQuote } from "@flux/domain";
import { isAddressEqual, type Address } from "viem";
import { forwarderFactoryAbi, pathMessengerAbi } from "./abi";
import {
  CCTP_PATH_PROVIDER_ID,
  DEFAULT_SLIPPAGE_BPS,
  ESTIMATED_DURATION_SECONDS,
  FORWARD_GAS,
  QUOTE_TTL_SECONDS,
} from "./constants";
import type { CctpPathContext } from "./context";
import { quoteKeeperFee } from "./keeper-fee";
import { fetchDeliveryFee } from "./path-api";
import { applySlippage, shortfallBps } from "./pricing";
import { createTerms, serializePayload, type CctpPathPayload } from "./terms";
import { quoteSwap } from "./uniswap";

export type Amounts = { swapOutput: bigint; minOutput: bigint; deliveryFee: bigint };

/** What reaches Robinhood Chain for an amount, before anyone is named as its recipient. */
export type TransferPlan = { keeperFee: bigint; amounts: Amounts };

function supports({ deployment }: CctpPathContext, request: QuoteRequest): boolean {
  if (request.sourceChain !== "sui" || request.destinationChain !== "robinhood") return false;
  if (request.sourceAsset !== deployment.suiUsdcCoinType) return false;
  return isAddressEqual(request.destinationAsset as Address, deployment.robinhood.usdg);
}

/** False while Paxos has paused burns or the route has no room for this amount. */
async function pathAccepts(ctx: CctpPathContext, amount: bigint): Promise<boolean> {
  const messenger = { address: ctx.deployment.path.messenger, abi: pathMessengerAbi } as const;
  const timestamp = BigInt(Math.floor(ctx.now().getTime() / 1000));
  const [paused, remaining] = await Promise.all([
    ctx.parentChain.readContract({ ...messenger, functionName: "burnsPaused" }),
    ctx.parentChain.readContract({
      ...messenger,
      functionName: "getRemainingOutbound",
      args: [PATH_IDS.robinhoodChainId, PATH_IDS.usdgAssetDomain, timestamp],
    }),
  ]);
  return !paused && remaining >= amount;
}

function toRouteQuote(
  ctx: CctpPathContext,
  request: QuoteRequest,
  payload: CctpPathPayload,
  { swapOutput, minOutput, deliveryFee }: Amounts,
): RouteQuote {
  const expiresAt = new Date(ctx.now().getTime() + QUOTE_TTL_SECONDS * 1000);
  const { sourceAsset, destinationAsset } = request;
  const { keeperFee } = payload.terms;
  return {
    quoteId: payload.terms.transferId,
    providerId: CCTP_PATH_PROVIDER_ID,
    sourceChain: request.sourceChain,
    sourceAsset,
    destinationChain: request.destinationChain,
    destinationAsset,
    inputAmount: request.amount,
    expectedOutput: (swapOutput - deliveryFee).toString(),
    minimumOutput: (minOutput - deliveryFee).toString(),
    estimatedFee: (keeperFee + deliveryFee).toString(),
    fees: [
      { type: "network", amount: keeperFee.toString() },
      { type: "delivery", amount: deliveryFee.toString() },
    ],
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    priceImpactBps: shortfallBps(BigInt(request.amount) - keeperFee, swapOutput),
    expiresAt: expiresAt.toISOString(),
    routeSteps: [
      { chain: "sui", action: "burn", provider: "Circle CCTP", fromAsset: sourceAsset },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "robinhood", action: "mint", provider: "Paxos PATH", toAsset: destinationAsset },
    ],
    executionPayload: serializePayload(payload),
  };
}

async function quoteAmounts(
  ctx: CctpPathContext,
  request: Pick<QuoteRequest, "slippageBps">,
  swapInput: bigint,
): Promise<Amounts> {
  const { parentChainUsdc, parentChainUsdg, uniswap, path } = ctx.deployment;
  const [swapOutput, deliveryFee] = await Promise.all([
    quoteSwap(ctx, {
      tokenIn: parentChainUsdc,
      tokenOut: parentChainUsdg,
      amountIn: swapInput,
      fee: uniswap.poolFee,
    }),
    fetchDeliveryFee(path.apiUrl, PATH_IDS.robinhoodNetwork),
  ]);
  const minOutput = applySlippage(swapOutput, request.slippageBps ?? DEFAULT_SLIPPAGE_BPS);
  return { swapOutput, minOutput, deliveryFee };
}

/** Null when the amount is too small or PATH cannot take it right now. */
export async function planTransfer(
  ctx: CctpPathContext,
  request: Pick<QuoteRequest, "amount" | "slippageBps">,
): Promise<TransferPlan | null> {
  const keeperFee = await quoteKeeperFee(ctx, FORWARD_GAS);
  const swapInput = BigInt(request.amount) - keeperFee;
  if (swapInput <= 0n) return null;
  const amounts = await quoteAmounts(ctx, request, swapInput);
  const { swapOutput, minOutput, deliveryFee } = amounts;
  if (minOutput <= deliveryFee || !(await pathAccepts(ctx, swapOutput))) return null;
  return { keeperFee, amounts };
}

/** Fixes the recipient in the terms and asks the factory which address they lead to. */
export async function createForwarder(
  ctx: CctpPathContext,
  { keeperFee, amounts }: TransferPlan,
  to: { recipient: string; refundRecipient?: string },
): Promise<CctpPathPayload> {
  const { feeRecipient } = ctx;
  const terms = createTerms({
    ...to,
    minOutput: amounts.minOutput,
    keeperFee,
    feeRecipient,
    now: ctx.now(),
  });
  const forwarder = await ctx.parentChain.readContract({
    address: ctx.forwarderFactory,
    abi: forwarderFactoryAbi,
    functionName: "predict",
    args: [terms],
  });
  return { forwarder, terms };
}

export async function quoteTransfer(ctx: CctpPathContext, request: QuoteRequest): Promise<RouteQuote[]> {
  if (!supports(ctx, request)) return [];
  const plan = await planTransfer(ctx, request);
  if (!plan) return [];
  const payload = await createForwarder(ctx, plan, { recipient: request.recipient });
  return [toRouteQuote(ctx, request, payload, plan.amounts)];
}
