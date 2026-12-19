const BPS = 10_000n;

/** The least output accepted for a quoted one. Rounds down. */
export function applySlippage(quoted: bigint, slippageBps: number): bigint {
  return (quoted * (BPS - BigInt(slippageBps))) / BPS;
}

/** Raises a cost by a safety margin. Rounds up. */
export function addMargin(cost: bigint, marginBps: number): bigint {
  return (cost * (BPS + BigInt(marginBps)) + BPS - 1n) / BPS;
}

/**
 * How far a stablecoin swap falls short of 1:1, in basis points, rounded up. Covers the pool fee,
 * the price impact and a pool that is off its peg, so a badly priced pool is never offered.
 */
export function shortfallBps(input: bigint, output: bigint): number {
  if (output >= input) return 0;
  return Number(((input - output) * BPS + input - 1n) / input);
}
