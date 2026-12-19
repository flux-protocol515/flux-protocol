import type { RouteQuote } from "@flux/domain";
import { getAddress, type Address } from "viem";
import { CCTP_PATH_PROVIDER_ID, ESTIMATED_DURATION_SECONDS, QUOTE_TTL_SECONDS } from "../cctp-path/constants";
import { createContext, type CctpPathConfig, type CctpPathContext } from "../cctp-path/context";
import { priceGasCost } from "../cctp-path/keeper-fee";
import { applySlippage } from "../cctp-path/pricing";
import { createForwarder, planTransfer, type TransferPlan } from "../cctp-path/quote";
import { serializePayload } from "../cctp-path/terms";
import { stockReceiverFactoryAbi } from "./abi";
import type { StocksContext } from "./context";
import { quoteStockSwap } from "./pools";
import { evaluatePrice, type PriceGuardOptions } from "./price-guard";
import { createPurchaseTerms, serializePurchase, type StockPurchase } from "./purchase-terms";
import { isGenuineStock, readStockToken } from "./token";

/** Deploying a receiver and buying, measured on a fork of Robinhood Chain and rounded up. */
const STOCK_BUY_GAS = 1_200_000n;

export type StockQuoterConfig = CctpPathConfig & { stocks: StocksContext; factory: Address };

/** Addresses come from the registry and the user as plain strings and are checked here. */
export type StockQuoteInput = Omit<StockQuoteRequest, "stock" | "recipient"> & {
  stock: { address: string; decimals: number; poolFee: number; priceFeed: string | null };
  recipient: string;
};

type StockQuoteRequest = {
  stock: { address: Address; decimals: number; poolFee: number; priceFeed: Address | null };
  /** USDC on Sui, in base units. */
  amount: string;
  recipient: Address;
  slippageBps: number;
  /** How long the keeper tries to buy before the USDG may go to the recipient, from now. */
  releaseAfterSeconds: number;
  guard: PriceGuardOptions;
};

export type StockQuoteResult =
  | { state: "quoted"; quote: RouteQuote }
  | { state: "refused"; reason: "stock_unavailable" | "amount_too_small" | "price_unfair" };

export type StockQuoter = { quote(input: StockQuoteInput): Promise<StockQuoteResult> };

type Context = { transfer: CctpPathContext; stocks: StocksContext; factory: Address };
type Outputs = { buyFee: bigint; expectedStock: bigint; minStock: bigint };

async function isBuyable(ctx: StocksContext, address: Address): Promise<boolean> {
  if (!(await isGenuineStock(ctx, address))) return false;
  return !(await readStockToken(ctx, address)).isPaused;
}

async function quoteBuyFee({ transfer, stocks }: Context): Promise<bigint> {
  return priceGasCost(transfer, STOCK_BUY_GAS * (await stocks.robinhood.getGasPrice()));
}

/** The minimum assumes the least USDG that may arrive, so a normal trip never blocks the purchase. */
async function quoteOutputs(ctx: Context, request: StockQuoteRequest, plan: TransferPlan) {
  const { swapOutput, minOutput, deliveryFee } = plan.amounts;
  const buyFee = await quoteBuyFee(ctx);
  const expectedIn = swapOutput - deliveryFee - buyFee;
  const leastIn = minOutput - deliveryFee - buyFee;
  if (leastIn <= 0n) return null;
  const swap = { tokenIn: ctx.stocks.usdg, tokenOut: request.stock.address, fee: request.stock.poolFee };
  const [expectedStock, leastStock] = await Promise.all([
    quoteStockSwap(ctx.stocks, { ...swap, amountIn: expectedIn }),
    quoteStockSwap(ctx.stocks, { ...swap, amountIn: leastIn }),
  ]);
  return { buyFee, expectedIn, expectedStock, minStock: applySlippage(leastStock, request.slippageBps) };
}

async function createPurchase(
  ctx: Context,
  request: StockQuoteRequest,
  { buyFee, minStock }: Outputs,
): Promise<StockPurchase> {
  const terms = createPurchaseTerms({
    stock: request.stock.address,
    poolFee: request.stock.poolFee,
    recipient: request.recipient,
    minStock,
    releaseAfter: BigInt(Math.floor(ctx.transfer.now().getTime() / 1000) + request.releaseAfterSeconds),
    keeperFee: buyFee,
    feeRecipient: ctx.transfer.feeRecipient,
  });
  const receiver = await ctx.stocks.robinhood.readContract({
    address: ctx.factory,
    abi: stockReceiverFactoryAbi,
    functionName: "predict",
    args: [terms],
  });
  return { factory: ctx.factory, receiver, terms };
}

type Parts = {
  plan: TransferPlan;
  outputs: Outputs;
  executionPayload: unknown;
  quoteId: string;
  referencePriceUsd?: string;
};

function toRouteQuote(ctx: CctpPathContext, request: StockQuoteRequest, parts: Parts): RouteQuote {
  const { plan, outputs, executionPayload, quoteId } = parts;
  const networkFee = plan.keeperFee + outputs.buyFee;
  const { deliveryFee } = plan.amounts;
  const sourceAsset = ctx.deployment.suiUsdcCoinType;
  return {
    quoteId,
    providerId: CCTP_PATH_PROVIDER_ID,
    sourceChain: "sui",
    sourceAsset,
    destinationChain: "robinhood",
    destinationAsset: request.stock.address,
    inputAmount: request.amount,
    expectedOutput: outputs.expectedStock.toString(),
    minimumOutput: outputs.minStock.toString(),
    estimatedFee: (networkFee + deliveryFee).toString(),
    fees: [
      { type: "network", amount: networkFee.toString() },
      { type: "delivery", amount: deliveryFee.toString() },
    ],
    estimatedDurationSeconds: ESTIMATED_DURATION_SECONDS,
    referencePriceUsd: parts.referencePriceUsd,
    expiresAt: new Date(ctx.now().getTime() + QUOTE_TTL_SECONDS * 1000).toISOString(),
    routeSteps: [
      { chain: "sui", action: "burn", provider: "Circle CCTP", fromAsset: sourceAsset },
      { chain: "parent", action: "swap", provider: "Uniswap" },
      { chain: "robinhood", action: "mint", provider: "Paxos PATH" },
      { chain: "robinhood", action: "buy", provider: "Uniswap", toAsset: request.stock.address },
    ],
    executionPayload,
  };
}

async function quotePurchase(ctx: Context, request: StockQuoteRequest): Promise<StockQuoteResult> {
  const { stock } = request;
  if (!(await isBuyable(ctx.stocks, stock.address))) return { state: "refused", reason: "stock_unavailable" };
  // The stablecoin leg keeps its own, tighter default; the request's slippage is for the stock.
  const plan = await planTransfer(ctx.transfer, { amount: request.amount });
  const outputs = plan && (await quoteOutputs(ctx, request, plan));
  if (!plan || !outputs) return { state: "refused", reason: "amount_too_small" };
  const priced = {
    ...stock,
    stock: stock.address,
    usdgIn: outputs.expectedIn,
    stockOut: outputs.expectedStock,
  };
  const priceCheck = await evaluatePrice(ctx.stocks, priced, request.guard);
  if (!priceCheck.fair || priceCheck.referencePrice === null)
    return { state: "refused", reason: "price_unfair" };
  const purchase = await createPurchase(ctx, request, outputs);
  const payload = await createForwarder(ctx.transfer, plan, {
    recipient: purchase.receiver,
    refundRecipient: request.recipient,
  });
  const executionPayload = { ...serializePayload(payload), purchase: serializePurchase(purchase) };
  const parts = {
    plan,
    outputs,
    executionPayload,
    quoteId: payload.terms.transferId,
    referencePriceUsd: priceCheck.referencePrice.toFixed(2),
  };
  return { state: "quoted", quote: toRouteQuote(ctx.transfer, request, parts) };
}

function normalize({ stock, recipient, ...rest }: StockQuoteInput): StockQuoteRequest {
  return {
    ...rest,
    recipient: getAddress(recipient),
    stock: {
      ...stock,
      address: getAddress(stock.address),
      priceFeed: stock.priceFeed === null ? null : getAddress(stock.priceFeed),
    },
  };
}

/** Quotes Sui USDC to a stock on Robinhood Chain: the normal transfer, ending in a purchase. */
export function createStockQuoter({ stocks, factory, ...config }: StockQuoterConfig): StockQuoter {
  const ctx = { transfer: createContext(config), stocks, factory };
  return { quote: async (input) => quotePurchase(ctx, normalize(input)) };
}
