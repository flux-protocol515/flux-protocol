// Token amounts are always integer strings in base units.
// Floats are never used, so no precision is lost.
const BASE_UNIT_PATTERN = /^(0|[1-9]\d*)$/;

export function isBaseUnitAmount(value: string): boolean {
  return BASE_UNIT_PATTERN.test(value);
}

export function isPositiveBaseUnitAmount(value: string): boolean {
  return isBaseUnitAmount(value) && BigInt(value) > 0n;
}

const DECIMAL_PATTERN = /^(\d+)(?:\.(\d*))?$/;

/**
 * Converts a human-entered decimal ("12.5") into a base unit string ("12500000" for 6 decimals).
 * Returns null for malformed input or too many decimal places, so callers never round silently.
 */
export function toBaseUnits(value: string, decimals: number): string | null {
  const match = DECIMAL_PATTERN.exec(value.trim());
  if (!match) return null;
  const [, whole = "0", fraction = ""] = match;
  if (fraction.length > decimals) return null;
  return BigInt(whole + fraction.padEnd(decimals, "0")).toString();
}

/** Formats a base unit amount for display, e.g. ("1500000", 6) -> "1.5". */
export function fromBaseUnits(value: string, decimals: number): string {
  const padded = value.padStart(decimals + 1, "0");
  const whole = padded.slice(0, padded.length - decimals);
  const fraction = padded.slice(padded.length - decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}
