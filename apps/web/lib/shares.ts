import { fromBaseUnits } from "@flux/domain";

const MULTIPLIER_UNIT = 10n ** 18n;
const SHOWN_DECIMALS = 6;

/** Dollars per share for a purchase, from base units of a 6-decimal dollar token. */
export function pricePerShare(
  dollars: bigint,
  units: string,
  stock: { decimals: number; uiMultiplier: string },
): string | null {
  const shares = (BigInt(units) * BigInt(stock.uiMultiplier)) / MULTIPLIER_UNIT;
  if (shares <= 0n || dollars <= 0n) return null;
  const cents = (dollars * 10n ** BigInt(stock.decimals)) / shares / 10_000n;
  return `$${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

/** Token units to shares. The multiplier changes with splits and dividends, the balance does not. */
export function toShares(units: string, stock: { decimals: number; uiMultiplier: string }): string {
  const scaled = (BigInt(units) * BigInt(stock.uiMultiplier)) / MULTIPLIER_UNIT;
  const [whole = "0", fraction = ""] = fromBaseUnits(scaled.toString(), stock.decimals).split(".");
  const shown = fraction.slice(0, SHOWN_DECIMALS).replace(/0+$/, "");
  if (whole === "0" && !shown && scaled > 0n) return `<0.${"0".repeat(SHOWN_DECIMALS - 1)}1`;
  return shown ? `${whole}.${shown}` : whole;
}
