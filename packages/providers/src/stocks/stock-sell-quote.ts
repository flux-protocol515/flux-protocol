import { createHash, randomUUID } from "node:crypto";
import { PATH_IDS, type RouteQuote } from "@flux/domain";
import { getAddress, keccak256, pad, toHex, type Address, type Hex } from "viem";
import { reverseForwarderFactoryAbi } from "../cctp-path/abi";
import {
  CCTP_PATH_PROVIDER_ID,
  DEFAULT_SLIPPAGE_BPS,
  ESTIMATED_DURATION_SECONDS,
  QUOTE_TTL_SECONDS,
  REFUND_WINDOW_SECONDS,
  REVERSE_GAS,
} from "../cctp-path/constants";
import { createContext, type CctpPathConfig, type CctpPathContext } from "../cctp-path/context";
import { quoteKeeperFee } from "../cctp-path/keeper-fee";
import { applySlippage } from "../cctp-path/pricing";
import { serializeReversePayload, type ReverseTerms } from "../cctp-path/reverse";
import { quoteSwap } from "../cctp-path/uniswap";
import type { StocksContext } from "./context";
import { quoteStockSwap } from "./pools";
import { evaluatePrice, type PriceGuardOptions } from "./price-guard";
import type { StockQuoteResult } from "./stock-quote";
import { isGenuineStock, readStockToken } from "./token";

export type StockSellQuoterConfig = CctpPathConfig & { stocks: StocksContext; sellRouter: Address };

export type StockSellQuoteInput = {
  stock: { address: string; decimals: number; poolFee: number; priceFeed: string | null };
  /** Stock tokens in base units (18 decimals). */
  amount: string;
  sender: string;
  recipient: string;
  slippageBps: number;
  guard: PriceGuardOptions;
};

export type StockSellQuoter = { quote(input: StockSellQuoteInput): Promise<StockQuoteResult> };

async function isSellable(ctx: StocksContext, address: Address): Promise<boolean> {
  if (!(await isGenuineStock(ctx, address))) return false;
  return !(await readStockToken(ctx, address)).isPaused;
}

function buildReverseTerms(
  ctx: CctpPathContext,
  sender: Address,
  recipient: Hex,
  minOutput: bigint,
  keeperFee: bigint,
): ReverseTerms {
  return {
    suiRecipient: pad(recipient, { size: 32 }),
    refundRecipient: sender,
    refundAfter: BigInt(Math.floor(ctx.now().getTime() / 1000) + REFUND_WINDOW_SECONDS),
    minOutput,
    keeperFee,
    feeRecipient: ctx.feeRecipient,
    transferId: keccak256(toHex(randomUUID())),
  };
}

async function quoteSell(
  transfer: CctpPathContext,
  stocks: StocksContext,
  sellRouter: Address,
  input: StockSellQuoteInput,
): Promise<StockQuoteResult> {
  if (!transfer.reverseForwarderFactory) return { state: "refused", reason: "stock_unavailable" };
  const stockAddress = getAddress(input.stock.address);
  const priceFeed = input.stock.priceFeed ? getAddress(input.stock.priceFeed) : null;
  if (!(await isSellable(stocks, stockAddress))) return { state: "refused", reason: "stock_unavailable" };

  const stockAmount = BigInt(input.amount);
  const expectedUsdg = await quoteStockSwap(stocks, {
    tokenIn: stockAddress,
    tokenOut: stocks.usdg,
    fee: input.stock.poolFee,
    amountIn: stockAmount,
  });

  const priceCheck = await evaluatePrice(
    stocks,
    {
      stock: stockAddress,
      decimals: input.stock.decimals,
      priceFeed,
      poolFee: input.stock.poolFee,
      usdgIn: expectedUsdg,
      stockOut: stockAmount,
    },
    input.guard,
  );
  if (!priceCheck.fair || priceCheck.referencePrice === null) {
    return { state: "refused", reason: "price_unfair" };
  }

  const minUsdgOut = applySlippage(expectedUsdg, input.slippageBps);
  const keeperFee = await quoteKeeperFee(transfer, REVERSE_GAS);
  const expectedSwapIn = expectedUsdg - keeperFee;
  const minSwapIn = minUsdgOut - keeperFee;
  if (expectedSwapIn <= 0n || minSwapIn <= 0n) return { state: "refused", reason: "amount_too_small" };

  const { parentChainUsdc, parentChainUsdg, uniswap, suiUsdcCoinType } = transfer.deployment;
  const [expectedUsdc, leastSwapOut] = await Promise.all([
    quoteSwap(transfer, { tokenIn: parentChainUsdg, tokenOut: parentChainUsdc, amountIn: expectedSwapIn, fee: uniswap.poolFee }),
    quoteSwap(transfer, { tokenIn: parentChainUsdg, tokenOut: parentChainUsdc, amountIn: minSwapIn, fee: uniswap.poolFee }),
  ]);
  const minUsdc = applySlippage(leastSwapOut, DEFAULT_SLIPPAGE_BPS);
  if (minUsdc <= 0n) return { state: "refused", reason: "amount_too_small" };

  const terms = buildReverseTerms(
    transfer,
    getAddress(input.sender),
    input.recipient as Hex,
    minUsdc,
    keeperFee,
  );
  const forwarder = await transfer.parentChain.readContract({
    address: transfer.reverseForwarderFactory,
    abi: reverseForwarderFactoryAbi,
    functionName: "predict",
    args: [terms],
  });

  const payload = serializeReversePayload({ direction: "reverse", forwarder, terms });
  const executionPayload = {
    ...payload,
    sell: {
      router: sellRouter,
      stock: stockAddress,
      poolFee: input.stock.poolFee,
      stockAmount: input.amount,
      minUsdgOut: minUsdgOut.toString(),
    },
  };

  const quote: RouteQuote = {
    quoteId: terms.transferId,
    providerId: CCTP_PATH_PROVIDER_ID,
    sourceChain: "robinhood",
    sourceAsset: stockAddress,
    destinationChain: "sui",
    destinationAsset: suiUsdcCoinType,
    inputAmount: input.amount,
    expectedOutput: expectedUsdc.toString(),
    minimumOutput: minUsdc.toString(),
    estimatedFee: keeperFee.toString(),
    fees: [{ type: "network", amount: keeperFee.toString() }],
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    referencePriceUsd: priceCheck.referencePrice.toFixed(2),
    expiresAt: new Date(transfer.now().getTime() + QUOTE_TTL_SECONDS * 1000).toISOString(),
    routeSteps: [
      { chain: "robinhood", action: "sell", provider: "Uniswap", fromAsset: stockAddress },
      { chain: "robinhood", action: "burn", provider: "Paxos PATH" },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "sui", action: "mint", provider: "Circle CCTP", toAsset: suiUsdcCoinType },
    ],
    executionPayload,
  };

  return { state: "quoted", quote };
}

/** Quotes selling a stock on Robinhood Chain into USDC on Sui via SellRouter + reverse PATH/CCTP. */
export function createStockSellQuoter({
  stocks,
  sellRouter,
  ...config
}: StockSellQuoterConfig): StockSellQuoter {
  const transfer = createContext(config);
  return { quote: (input) => quoteSell(transfer, stocks, sellRouter, input) };
}
