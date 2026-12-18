import { PATH_IDS, type QuoteRequest, type RouteQuote } from "@flux/domain";
import { isAddressEqual, type Address } from "viem";
import { forwarderFactoryAbi, pathMessengerAbi, quoterV2Abi } from "./abi";
import {
  CCTP_PATH_PROVIDER_ID,
  DEFAULT_SLIPPAGE_BPS,
  ESTIMATED_DURATION_SECONDS,
  QUOTE_TTL_SECONDS,
} from "./constants";
import type { CctpPathContext } from "./context";
import { fetchDeliveryFee } from "./path-api";
import { applySlippage, shortfallBps } from "./pricing";
import { createTerms, serializePayload, type CctpPathPayload } from "./terms";

type Amounts = { swapOutput: bigint; minOutput: bigint; fee: bigint };

function supports({ deployment }: CctpPathContext, request: QuoteRequest): boolean {
  if (request.sourceChain !== "sui" || request.destinationChain !== "robinhood") return false;
  if (request.sourceAsset !== deployment.suiUsdcCoinType) return false;
  return isAddressEqual(request.destinationAsset as Address, deployment.robinhood.usdg);
}

async function quoteSwap({ deployment, parentChain }: CctpPathContext, amountIn: bigint): Promise<bigint> {
  const { result } = await parentChain.simulateContract({
    address: deployment.uniswap.quoterV2,
    abi: quoterV2Abi,
    functionName: "quoteExactInputSingle",
    args: [
      {
        tokenIn: deployment.parentChainUsdc,
        tokenOut: deployment.parentChainUsdg,
        amountIn,
        fee: deployment.uniswap.poolFee,
        sqrtPriceLimitX96: 0n,
      },
    ],
  });
  return result[0];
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
  { swapOutput, minOutput, fee }: Amounts,
): RouteQuote {
  const expiresAt = new Date(ctx.now().getTime() + QUOTE_TTL_SECONDS * 1000);
  const { sourceAsset, destinationAsset } = request;
  return {
    quoteId: payload.terms.transferId,
    providerId: CCTP_PATH_PROVIDER_ID,
    sourceChain: request.sourceChain,
    sourceAsset,
    destinationChain: request.destinationChain,
    destinationAsset,
    inputAmount: request.amount,
    expectedOutput: (swapOutput - fee).toString(),
    minimumOutput: (minOutput - fee).toString(),
    estimatedFee: fee.toString(),
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    priceImpactBps: shortfallBps(BigInt(request.amount), swapOutput),
    expiresAt: expiresAt.toISOString(),
    routeSteps: [
      { chain: "sui", action: "burn", provider: "Circle CCTP", fromAsset: sourceAsset },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "robinhood", action: "mint", provider: "Paxos PATH", toAsset: destinationAsset },
    ],
    executionPayload: serializePayload(payload),
  };
}

export async function quoteTransfer(ctx: CctpPathContext, request: QuoteRequest): Promise<RouteQuote[]> {
  if (!supports(ctx, request)) return [];
  const [swapOutput, fee] = await Promise.all([
    quoteSwap(ctx, BigInt(request.amount)),
    fetchDeliveryFee(ctx.deployment.path.apiUrl, PATH_IDS.robinhoodNetwork),
  ]);
  const minOutput = applySlippage(swapOutput, request.slippageBps ?? DEFAULT_SLIPPAGE_BPS);
  if (minOutput <= fee || !(await pathAccepts(ctx, swapOutput))) return [];
  const terms = createTerms({ recipient: request.recipient, minOutput, now: ctx.now() });
  const forwarder = await ctx.parentChain.readContract({
    address: ctx.forwarderFactory,
    abi: forwarderFactoryAbi,
    functionName: "predict",
    args: [terms],
  });
  return [toRouteQuote(ctx, request, { forwarder, terms }, { swapOutput, minOutput, fee })];
}
