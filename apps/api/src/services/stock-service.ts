import { ERROR_CODES, type QuoteView, type StockView } from "@flux/domain";
import type { ApiEnv } from "@flux/config/server";
import type {
  ProvidersRepository,
  QuotesRepository,
  StockLogosRepository,
  StockRow,
  StocksRepository,
} from "@flux/db";
import type { StockQuoter, StockQuoteResult, StockSellQuoter } from "@flux/providers";
import { AppError } from "../errors";
import { persistQuote } from "./quote-service";
import { toQuoteView, toStockView } from "./views";

/** Row in `providers` that switches every purchase on or off. */
const SWITCH_ID = "stocks";
const USDC_UNIT = 1_000_000n;

type Policy = Pick<
  ApiEnv,
  | "STOCK_MAX_ORDER_USDC"
  | "STOCK_SLIPPAGE_BPS"
  | "STOCK_RELEASE_AFTER_SECONDS"
  | "STOCK_MAX_PRICE_DEVIATION_BPS"
  | "STOCK_MAX_FEED_AGE_SECONDS"
>;

export type StockServiceDeps = {
  policy: Policy;
  stocks: StocksRepository;
  logos: StockLogosRepository;
  providers: ProvidersRepository;
  quotes: QuotesRepository;
  /** Null until the receiver factory is configured. */
  quoter: StockQuoter | null;
  /** Null until the sell router is configured. */
  sellQuoter?: StockSellQuoter | null;
};

export type StockQuoteInput = {
  assetId: string;
  amount: string;
  sender: string;
  recipient: string;
  slippageBps?: number;
};

const REFUSALS: Record<Extract<StockQuoteResult, { state: "refused" }>["reason"], AppError> = {
  stock_unavailable: new AppError(
    ERROR_CODES.STOCKS_UNAVAILABLE,
    "This stock cannot be bought right now",
    409,
  ),
  amount_too_small: new AppError(ERROR_CODES.VALIDATION_FAILED, "Amount does not cover the fees", 422),
  price_unfair: new AppError(
    ERROR_CODES.PRICE_UNAVAILABLE,
    "The market price is too far from the reference price. Try again later.",
    409,
  ),
};

const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** The smallest of the global, the measured and the admin limit. Null while nothing can be bought. */
export function maxOrderOf(row: StockRow, globalMaxUsdc: number): bigint | null {
  if (row.is_token_paused || row.pool_fee === null || row.max_order_usdg === null) return null;
  const measured = min(BigInt(globalMaxUsdc) * USDC_UNIT, BigInt(row.max_order_usdg));
  return row.admin_max_order_usdg ? min(measured, BigInt(row.admin_max_order_usdg)) : measured;
}

async function isSwitchedOn({ providers, quoter }: StockServiceDeps): Promise<boolean> {
  if (!quoter) return false;
  return (await providers.listEnabled()).some(({ id }) => id === SWITCH_ID);
}

async function findEnabled({ stocks }: StockServiceDeps, id: string): Promise<StockRow> {
  const row = await stocks.findById(id);
  if (!row?.is_enabled) throw new AppError(ERROR_CODES.NOT_FOUND, "Stock not found", 404);
  return row;
}

function toPurchasableStock(row: StockRow) {
  if (row.pool_fee === null) throw REFUSALS.stock_unavailable;
  return {
    address: row.token_address,
    decimals: row.decimals,
    poolFee: row.pool_fee,
    priceFeed: row.price_feed,
  };
}

async function requestQuote(deps: StockServiceDeps, input: StockQuoteInput): Promise<QuoteView> {
  const { policy, quoter } = deps;
  if (!quoter || !(await isSwitchedOn(deps)))
    throw new AppError(ERROR_CODES.STOCKS_UNAVAILABLE, "Stock purchases are paused", 503);
  const row = await findEnabled(deps, input.assetId);
  if (input.recipient.toLowerCase() === row.token_address)
    throw new AppError(ERROR_CODES.VALIDATION_FAILED, "Recipient cannot be the stock token itself", 422);
  const maxOrder = maxOrderOf(row, policy.STOCK_MAX_ORDER_USDC);
  if (maxOrder === null) throw REFUSALS.stock_unavailable;
  if (BigInt(input.amount) > maxOrder)
    throw new AppError(ERROR_CODES.AMOUNT_TOO_LARGE, "Amount is above the limit for this stock", 422);
  const result = await quoter.quote({
    stock: toPurchasableStock(row),
    amount: input.amount,
    recipient: input.recipient,
    slippageBps: input.slippageBps ?? policy.STOCK_SLIPPAGE_BPS,
    releaseAfterSeconds: policy.STOCK_RELEASE_AFTER_SECONDS,
    guard: {
      maxDeviationBps: policy.STOCK_MAX_PRICE_DEVIATION_BPS,
      maxFeedAgeSeconds: policy.STOCK_MAX_FEED_AGE_SECONDS,
    },
  });
  if (result.state === "refused") throw REFUSALS[result.reason];
  return toQuoteView(await persistQuote(deps.quotes, input, result.quote), result.quote);
}

async function requestSellQuote(deps: StockServiceDeps, input: StockQuoteInput): Promise<QuoteView> {
  const { policy, sellQuoter } = deps;
  if (!sellQuoter || !(await isSwitchedOn(deps)))
    throw new AppError(ERROR_CODES.STOCKS_UNAVAILABLE, "Stock sales are paused", 503);
  const row = await findEnabled(deps, input.assetId);
  if (row.is_token_paused || row.pool_fee === null) throw REFUSALS.stock_unavailable;
  const result = await sellQuoter.quote({
    stock: toPurchasableStock(row),
    amount: input.amount,
    sender: input.sender,
    recipient: input.recipient,
    slippageBps: input.slippageBps ?? policy.STOCK_SLIPPAGE_BPS,
    guard: {
      maxDeviationBps: policy.STOCK_MAX_PRICE_DEVIATION_BPS,
      maxFeedAgeSeconds: policy.STOCK_MAX_FEED_AGE_SECONDS,
    },
  });
  if (result.state === "refused") throw REFUSALS[result.reason];
  return toQuoteView(await persistQuote(deps.quotes, input, result.quote), result.quote);
}

export function createStockService(deps: StockServiceDeps) {
  const { stocks, logos, policy } = deps;
  const view = (row: StockRow, isOn: boolean): StockView =>
    toStockView(row, isOn ? maxOrderOf(row, policy.STOCK_MAX_ORDER_USDC) : null);
  return {
    async list(): Promise<StockView[]> {
      const [rows, isOn] = await Promise.all([stocks.listEnabled(), isSwitchedOn(deps)]);
      return rows.map((row) => view(row, isOn));
    },
    async get(id: string): Promise<StockView> {
      return view(await findEnabled(deps, id), await isSwitchedOn(deps));
    },
    async getLogo(id: string): Promise<{ file: Uint8Array; contentType: string }> {
      const row = await findEnabled(deps, id);
      if (!row.logo_path || !row.logo_content_type)
        throw new AppError(ERROR_CODES.NOT_FOUND, "Logo not found", 404);
      return { file: await logos.download(row.logo_path), contentType: row.logo_content_type };
    },
    requestQuote: (input: StockQuoteInput) => requestQuote(deps, input),
    requestSellQuote: (input: StockQuoteInput) => requestSellQuote(deps, input),
  };
}

export type StockService = ReturnType<typeof createStockService>;
