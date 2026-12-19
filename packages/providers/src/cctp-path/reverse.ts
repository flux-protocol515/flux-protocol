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
import { pathMessengerAbi, reverseForwarderFactoryAbi } from "./abi";
import { sellRouterAbi } from "../stocks/abi";
import {
  CCTP_PATH_PROVIDER_ID,
  DEFAULT_SLIPPAGE_BPS,
  ESTIMATED_DURATION_SECONDS,
  QUOTE_TTL_SECONDS,
  REFUND_WINDOW_SECONDS,
  REVERSE_GAS,
} from "./constants";
import type { CctpPathContext } from "./context";
import { quoteKeeperFee } from "./keeper-fee";
import { applySlippage, shortfallBps } from "./pricing";
import { quoteSwap } from "./uniswap";
import type { UnsignedTransaction } from "../types";

export type ReverseTerms = {
  suiRecipient: Hex;
  refundRecipient: Address;
  refundAfter: bigint;
  /** Least USDC the swap may return after the keeper fee. */
  minOutput: bigint;
  /** In USDG. Fixed here, so nobody can raise it once the user has accepted the quote. */
  keeperFee: bigint;
  feeRecipient: Address;
  transferId: Hex;
};

/** Terms of transfers quoted before the keeper fee existed. */
export type LegacyReverseTerms = Omit<ReverseTerms, "keeperFee" | "feeRecipient">;

export type ReversePayload = { direction: "reverse"; forwarder: Address; terms: ReverseTerms };

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);
const evmAddr = hex.length(42).transform((v) => getAddress(v));
const bytes32 = hex.length(66).transform((v) => v as Hex);
const uint = z.string().regex(/^\d+$/).transform(BigInt);

/** A stored payload, which may be older than the keeper fee. */
export type StoredReversePayload = Omit<ReversePayload, "terms"> & {
  terms: ReverseTerms | LegacyReverseTerms;
};

const legacyTermsSchema = z.object({
  suiRecipient: bytes32,
  refundRecipient: evmAddr,
  refundAfter: uint,
  minOutput: uint,
  transferId: bytes32,
});

const termsSchema = legacyTermsSchema.extend({ keeperFee: uint, feeRecipient: evmAddr });

const reverseMarker = z.object({ direction: z.literal("reverse") });

/** Strict, so terms with only half of the fee fields are rejected instead of read as old ones. */
const sellMetadataSchema = z.object({
  router: evmAddr,
  stock: evmAddr,
  poolFee: z.number().int().positive(),
  stockAmount: z.string().regex(/^\d+$/),
  minUsdgOut: z.string().regex(/^\d+$/),
});

const reversePayloadSchema = z.object({
  direction: z.literal("reverse"),
  forwarder: evmAddr,
  terms: z.union([termsSchema, legacyTermsSchema.strict()]),
  sell: sellMetadataSchema.optional(),
});

/** Looks at the direction only, so a damaged reverse payload can never pass as a forward one. */
export function isReverseExecutionPayload(value: unknown): boolean {
  return reverseMarker.safeParse(value).success;
}

export function parseReversePayload(value: unknown): StoredReversePayload {
  return reversePayloadSchema.parse(value);
}

export function serializeReversePayload({ terms, ...payload }: ReversePayload) {
  return {
    ...payload,
    terms: {
      ...terms,
      refundAfter: terms.refundAfter.toString(),
      minOutput: terms.minOutput.toString(),
      keeperFee: terms.keeperFee.toString(),
    },
  };
}

export function isReverseQuoteRequest(
  { deployment, reverseForwarderFactory }: CctpPathContext,
  req: QuoteRequest,
) {
  if (!reverseForwarderFactory) return false;
  if (req.sourceChain !== "robinhood" || req.destinationChain !== "sui") return false;
  if (req.destinationAsset !== deployment.suiUsdcCoinType) return false;
  return isAddressEqual(req.sourceAsset as Address, deployment.robinhood.usdg);
}

function createReverseTerms(
  { feeRecipient, now }: CctpPathContext,
  request: QuoteRequest,
  amounts: Pick<ReverseTerms, "minOutput" | "keeperFee">,
): ReverseTerms {
  return {
    suiRecipient: pad(request.recipient as Hex, { size: 32 }),
    refundRecipient: getAddress(request.sender),
    refundAfter: BigInt(Math.floor(now().getTime() / 1000) + REFUND_WINDOW_SECONDS),
    ...amounts,
    feeRecipient,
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
    estimatedFee: terms.keeperFee.toString(),
    fees: [{ type: "network", amount: terms.keeperFee.toString() }],
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    priceImpactBps: shortfallBps(BigInt(request.amount) - terms.keeperFee, amounts.swapOutput),
    expiresAt: expiresAt.toISOString(),
    routeSteps: [
      { chain: "robinhood", action: "burn", provider: "Paxos PATH", fromAsset: request.sourceAsset },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "sui", action: "mint", provider: "Circle CCTP", toAsset: request.destinationAsset },
    ],
    executionPayload: serializeReversePayload(payload),
  };
}

export async function quoteReverseTransfer(
  ctx: CctpPathContext,
  request: QuoteRequest,
): Promise<RouteQuote[]> {
  if (!isReverseQuoteRequest(ctx, request) || !ctx.reverseForwarderFactory) return [];
  const { parentChainUsdc, parentChainUsdg, uniswap } = ctx.deployment;
  const keeperFee = await quoteKeeperFee(ctx, REVERSE_GAS);
  const swapInput = BigInt(request.amount) - keeperFee;
  if (swapInput <= 0n) return [];
  const swapOutput = await quoteSwap(ctx, {
    tokenIn: parentChainUsdg,
    tokenOut: parentChainUsdc,
    amountIn: swapInput,
    fee: uniswap.poolFee,
  });
  const minOutput = applySlippage(swapOutput, request.slippageBps ?? DEFAULT_SLIPPAGE_BPS);
  if (minOutput <= 0n) return [];
  const terms = createReverseTerms(ctx, request, { minOutput, keeperFee });
  const forwarder = await ctx.parentChain.readContract({
    address: ctx.reverseForwarderFactory,
    abi: reverseForwarderFactoryAbi,
    functionName: "predict",
    args: [terms],
  });
  return [
    toReverseQuote(ctx, request, { direction: "reverse", forwarder, terms }, { swapOutput, minOutput }),
  ];
}

export function buildReverseSourceTransaction(ctx: CctpPathContext, quote: RouteQuote): UnsignedTransaction {
  const { forwarder, sell } = reversePayloadSchema.parse(quote.executionPayload);
  if (sell) {
    const recipient = pad(forwarder, { size: 32 });
    const data = encodeFunctionData({
      abi: sellRouterAbi,
      functionName: "sellAndBridge",
      args: [
        sell.stock,
        sell.poolFee,
        BigInt(sell.stockAmount),
        BigInt(sell.minUsdgOut),
        PATH_IDS.ethereumChainId,
        recipient,
      ],
    });
    const evmPayload = JSON.stringify({
      chainId: ctx.deployment.robinhood.chainId,
      to: sell.router,
      data,
      approval: { token: sell.stock, spender: sell.router, amount: sell.stockAmount },
      permit: {
        token: sell.stock,
        spender: sell.router,
        amount: sell.stockAmount,
        poolFee: sell.poolFee,
        minUsdgOut: sell.minUsdgOut,
        destinationChainId: PATH_IDS.ethereumChainId,
        forwarder: recipient,
      },
    });
    return {
      chain: "robinhood",
      payload: evmPayload,
      payloadHash: createHash("sha256").update(evmPayload).digest("hex"),
    };
  }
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
