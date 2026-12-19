const HOUR_MS = 3_600_000;
/** The price 24 hours ago and one for every hour since. */
const FULL_LENGTH = 25;

/** One price per hour, oldest first. The last one belongs to the hour that starts at `at`. */
export type PriceHistory = { prices: number[]; at: number };

/** Keeps the first price of every hour. Starts over after a gap, because made-up prices would mislead. */
export function addPrice(history: PriceHistory | null, price: number, now: number): PriceHistory {
  const hour = Math.floor(now / HOUR_MS) * HOUR_MS;
  if (history?.at === hour) return history;
  const past = history && hour - history.at === HOUR_MS ? history.prices : [];
  return { prices: [...past, price].slice(-FULL_LENGTH), at: hour };
}

/** Whether the history covers 24 hours and is still being written. */
export function isComplete(history: PriceHistory | null, now: number): history is PriceHistory {
  return history !== null && history.prices.length === FULL_LENGTH && now - history.at < 2 * HOUR_MS;
}

/** Change over 24 hours and the line that leads to the price now. Null until a day has passed. */
export function summarizeHistory(history: PriceHistory, price: number) {
  const [dayAgo] = history.prices;
  if (history.prices.length < FULL_LENGTH || dayAgo === undefined) return null;
  return { changePercent: (price / dayAgo - 1) * 100, trend: [...history.prices, price] };
}
