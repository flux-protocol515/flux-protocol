// How long the indexer waits before giving up on a stage.

/** A source digest Circle has never seen after this long is treated as failed or fake. */
export const SOURCE_TIMEOUT_MS = 60 * 60 * 1000;

/** A transaction the user never signed is closed after this, so it stops showing as pending. */
export const UNSIGNED_TIMEOUT_MS = 15 * 60 * 1000;

/**
 * PATH normally delivers within minutes. An operator looks at it after this, well before the
 * Paxos authorization lapses (about 23 hours) and the mint can no longer be submitted by hand.
 */
export const ARRIVAL_TIMEOUT_MS = 2 * 60 * 60 * 1000;

/**
 * Paxos lets a USDG mint expire about 23 hours after signing it, and the funds are then out of
 * reach. The keeper mints right away, so a mint still open this long before the deadline is stuck.
 */
export const MINT_DEADLINE_ALERT_MS = 12 * 60 * 60 * 1000;

/** Alert when a reverse transfer waits this long on one step. The keeper keeps trying. */
export const REVERSE_STEP_ALERT_MS = 2 * 60 * 60 * 1000;

/** An operator takes over when the USDC is still not minted on Sui after this. */
export const SUI_MINT_TIMEOUT_MS = 24 * 60 * 60 * 1000;

/** Alert when USDG waits this long in a receiver. Past its release time it only needs one transaction. */
export const PURCHASE_ALERT_MS = 2 * 60 * 60 * 1000;

export function hasElapsed(since: string, durationMs: number, now: Date = new Date()): boolean {
  return now.getTime() - new Date(since).getTime() >= durationMs;
}
