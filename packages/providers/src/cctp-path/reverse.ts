import { createHash, randomUUID } from "node:crypto";
import { PATH_IDS, type QuoteRequest, type RouteQuote } from "@flux/domain";
import {
  encodeFunctionData,
  getAddress,
  isAddressEqual,
  keccak256,
  pad,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { z } from "zod";
import { pathMessengerAbi, quoterV2Abi, reverseForwarderFactoryAbi } from "./abi";
import {
  CCTP_PATH_PROVIDER_ID,
  DEFAULT_SLIPPAGE_BPS,
  ESTIMATED_DURATION_SECONDS,
  QUOTE_TTL_SECONDS,
  REFUND_WINDOW_SECONDS,
} from "./constants";
import type { CctpPathContext } from "./context";
import { applySlippage, shortfallBps } from "./pricing";
import type { UnsignedTransaction } from "../types";

export type ReverseTerms = {
  suiRecipient: Hex;
  refundRecipient: Address;
  refundAfter: bigint;
  minOutput: bigint;
  transferId: Hex;
};

export type ReversePayload = { direction: "reverse"; forwarder: Address; terms: ReverseTerms };

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);
const evmAddr = hex.length(42).transform((v) => getAddress(v));
const bytes32 = hex.length(66).transform((v) => v as Hex);
const uint = z.string().regex(/^\d+$/).transform(BigInt);

const reversePayloadSchema = z.object({
  direction: z.literal("reverse"),
  forwarder: evmAddr,
  terms: z.object({
    suiRecipient: bytes32,
    refundRecipient: evmAddr,
    refundAfter: uint,
    minOutput: uint,
    transferId: bytes32,
  }),
});

export function isReverseExecutionPayload(value: unknown): boolean {
  return reversePayloadSchema.safeParse(value).success;
}

export function isReverseQuoteRequest({ deployment, reverseForwarderFactory }: CctpPathContext, req: QuoteRequest) {
  if (!reverseForwarderFactory) return false;
  if (req.sourceChain !== "robinhood" || req.destinationChain !== "sui") return false;
  if (req.destinationAsset !== deployment.suiUsdcCoinType) return false;
  return isAddressEqual(req.sourceAsset as Address, deployment.robinhood.usdg);
}

async function quoteUsdgToUsdc({ deployment, parentChain }: CctpPathContext, amountIn: bigint): Promise<bigint> {
  const { result } = await parentChain.simulateContract({
    address: deployment.uniswap.quoterV2,
    abi: quoterV2Abi,
    functionName: "quoteExactInputSingle",
    args: [
      {
        tokenIn: deployment.parentChainUsdg,
        tokenOut: deployment.parentChainUsdc,
        amountIn,
        fee: deployment.uniswap.poolFee,
        sqrtPriceLimitX96: 0n,
      },
    ],
  });
  return result[0];
}

function createReverseTerms(request: QuoteRequest, minOutput: bigint, now: Date): ReverseTerms {
  return {
    suiRecipient: pad(request.recipient as Hex, { size: 32 }),
    refundRecipient: getAddress(request.sender),
    refundAfter: BigInt(Math.floor(now.getTime() / 1000) + REFUND_WINDOW_SECONDS),
    minOutput,
    transferId: keccak256(toHex(randomUUID())),
  };
}

function toReverseQuote(
  ctx: CctpPathContext,
  request: QuoteRequest,
  payload: ReversePayload,
  amounts: { swapOutput: bigint; minOutput: bigint },
): RouteQuote {
  const { terms } = payload;
  const expiresAt = new Date(ctx.now().getTime() + QUOTE_TTL_SECONDS * 1000);
  return {
    quoteId: terms.transferId,
    providerId: CCTP_PATH_PROVIDER_ID,
    sourceChain: request.sourceChain,
    sourceAsset: request.sourceAsset,
    destinationChain: request.destinationChain,
    destinationAsset: request.destinationAsset,
    inputAmount: request.amount,
    expectedOutput: amounts.swapOutput.toString(),
    minimumOutput: amounts.minOutput.toString(),
    estimatedFee: "0",
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    priceImpactBps: shortfallBps(BigInt(request.amount), amounts.swapOutput),
    expiresAt: expiresAt.toISOString(),
    routeSteps: [
      { chain: "robinhood", action: "burn", provider: "Paxos PATH", fromAsset: request.sourceAsset },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "sui", action: "mint", provider: "Circle CCTP", toAsset: request.destinationAsset },
    ],
    executionPayload: {
      ...payload,
      terms: { ...terms, refundAfter: terms.refundAfter.toString(), minOutput: terms.minOutput.toString() },
    },
  };
}

export async function quoteReverseTransfer(ctx: CctpPathContext, request: QuoteRequest): Promise<RouteQuote[]> {
  if (!isReverseQuoteRequest(ctx, request) || !ctx.reverseForwarderFactory) return [];
  const swapOutput = await quoteUsdgToUsdc(ctx, BigInt(request.amount));
  const minOutput = applySlippage(swapOutput, request.slippageBps ?? DEFAULT_SLIPPAGE_BPS);
  if (minOutput <= 0n) return [];
  const terms = createReverseTerms(request, minOutput, ctx.now());
  const forwarder = await ctx.parentChain.readContract({
    address: ctx.reverseForwarderFactory,
    abi: reverseForwarderFactoryAbi,
    functionName: "predict",
    args: [terms],
  });
  return [toReverseQuote(ctx, request, { direction: "reverse", forwarder, terms }, { swapOutput, minOutput })];
}

export function buildReverseSourceTransaction(ctx: CctpPathContext, quote: RouteQuote): UnsignedTransaction {
  const { forwarder } = reversePayloadSchema.parse(quote.executionPayload);
  const data = encodeFunctionData({
    abi: pathMessengerAbi,
    functionName: "sendTo",
    args: [
      ctx.deployment.robinhood.usdg,
      BigInt(quote.inputAmount),
      PATH_IDS.ethereumChainId,
      pad(forwarder, { size: 32 }),
      0n,
    ],
  });
  const evmPayload = JSON.stringify({
    chainId: ctx.deployment.robinhood.chainId,
    to: ctx.deployment.path.robinhoodMessenger,
    data,
    approval: {
      token: ctx.deployment.robinhood.usdg,
      spender: ctx.deployment.path.robinhoodMessenger,
      amount: quote.inputAmount,
    },
  });
  return {
    chain: "robinhood",
    payload: evmPayload,
    payloadHash: createHash("sha256").update(evmPayload).digest("hex"),
  };
}
