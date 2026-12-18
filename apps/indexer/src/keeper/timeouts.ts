// How long the indexer waits before giving up on a stage.

/** A source digest Circle has never seen after this long is treated as failed or fake. */
export const SOURCE_TIMEOUT_MS = 60 * 60 * 1000;

/** A transaction the user never signed is closed after this, so it stops showing as pending. */
export const UNSIGNED_TIMEOUT_MS = 24 * 60 * 60 * 1000;

/**
 * PATH normally delivers within minutes. An operator looks at it after this, well before the
 * Paxos authorization lapses (about 23 hours) and the mint can no longer be submitted by hand.
 */
export const ARRIVAL_TIMEOUT_MS = 2 * 60 * 60 * 1000;

export function hasElapsed(since: string, durationMs: number, now: Date = new Date()): boolean {
  return now.getTime() - new Date(since).getTime() >= durationMs;
}
