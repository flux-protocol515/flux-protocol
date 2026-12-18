import { isQuoteExpired, type RouteQuote } from "./quote";

// Ranks provider quotes for one request. Pure function: no I/O, easy to test.
export const ROUTE_LABELS = {
  BEST_OUTPUT: "Best output",
  FASTEST: "Fastest estimated route",
} as const;

export type RouteLabel = (typeof ROUTE_LABELS)[keyof typeof ROUTE_LABELS];

export type ScoredQuote = { quote: RouteQuote; score: number; labels: RouteLabel[] };

export type RankOptions = {
  now?: Date;
  /** Provider success rate between 0 and 1, by provider id. Unknown providers get a neutral value. */
  reliability?: Readonly<Record<string, number>>;
  /** Quotes with a higher price impact are dropped. */
  maxPriceImpactBps?: number;
};

// Output dominates: a faster route only wins when the amounts are close.
const WEIGHTS = { output: 0.75, speed: 0.1, reliability: 0.1, priceImpact: 0.05 } as const;
const NEUTRAL_RELIABILITY = 0.5;
const DEFAULT_MAX_PRICE_IMPACT_BPS = 300;
const RATIO_PRECISION = 1_000_000n;

type Context = { bestOutput: bigint; fastest: number | undefined; options: Required<RankOptions> };

/** value / max as a number in [0, 1], computed with bigint so large amounts stay exact. */
function ratio(value: bigint, max: bigint): number {
  if (max === 0n) return 0;
  return Number((value * RATIO_PRECISION) / max) / Number(RATIO_PRECISION);
}

function isEligible(quote: RouteQuote, options: Required<RankOptions>): boolean {
  if (isQuoteExpired(quote, options.now)) return false;
  if ((quote.priceImpactBps ?? 0) > options.maxPriceImpactBps) return false;
  return BigInt(quote.expectedOutput) > 0n;
}

function speedScore(quote: RouteQuote, fastest: number | undefined): number {
  const duration = quote.estimatedDurationSeconds;
  if (duration === undefined || fastest === undefined || duration <= 0) return 0;
  return fastest / duration;
}

function scoreQuote(quote: RouteQuote, { bestOutput, fastest, options }: Context): number {
  const reliability = options.reliability[quote.providerId] ?? NEUTRAL_RELIABILITY;
  const impact =
    1 - Math.min(quote.priceImpactBps ?? 0, options.maxPriceImpactBps) / options.maxPriceImpactBps;
  return (
    WEIGHTS.output * ratio(BigInt(quote.expectedOutput), bestOutput) +
    WEIGHTS.speed * speedScore(quote, fastest) +
    WEIGHTS.reliability * reliability +
    WEIGHTS.priceImpact * impact
  );
}

function labelsFor(quote: RouteQuote, { bestOutput, fastest }: Context): RouteLabel[] {
  const labels: RouteLabel[] = [];
  if (BigInt(quote.expectedOutput) === bestOutput) labels.push(ROUTE_LABELS.BEST_OUTPUT);
  if (fastest !== undefined && quote.estimatedDurationSeconds === fastest) labels.push(ROUTE_LABELS.FASTEST);
  return labels;
}

function buildContext(quotes: readonly RouteQuote[], options: Required<RankOptions>): Context {
  const bestOutput = quotes.reduce((best, quote) => {
    const output = BigInt(quote.expectedOutput);
    return output > best ? output : best;
  }, 0n);
  const durations = quotes.flatMap((quote) => quote.estimatedDurationSeconds ?? []).filter((d) => d > 0);
  const fastest = durations.length > 0 ? Math.min(...durations) : undefined;
  return { bestOutput, fastest, options };
}

/** Drops expired and high-impact quotes, then sorts the rest from best to worst. */
export function rankQuotes(quotes: readonly RouteQuote[], options: RankOptions = {}): ScoredQuote[] {
  const resolved: Required<RankOptions> = {
    now: options.now ?? new Date(),
    reliability: options.reliability ?? {},
    maxPriceImpactBps: options.maxPriceImpactBps ?? DEFAULT_MAX_PRICE_IMPACT_BPS,
  };
  const eligible = quotes.filter((quote) => isEligible(quote, resolved));
  const context = buildContext(eligible, resolved);
  return eligible
    .map((quote) => ({ quote, score: scoreQuote(quote, context), labels: labelsFor(quote, context) }))
    .sort((a, b) => b.score - a.score);
}
