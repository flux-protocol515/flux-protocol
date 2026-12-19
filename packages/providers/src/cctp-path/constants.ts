export const CCTP_PATH_PROVIDER_ID = "cctp-path";

/** Standard (finalized) CCTP transfer. Circle charges no fee for it, so maxFee stays 0. */
export const STANDARD_FINALITY_THRESHOLD = 2000;
export const STANDARD_TRANSFER_MAX_FEE = 0n;

/** Sui system object required by the USDC burn. */
export const SUI_DENY_LIST_ID = "0x403";

/** If the keeper never forwards, the recipient can reclaim funds on the parent chain after this. */
export const REFUND_WINDOW_SECONDS = 7 * 24 * 60 * 60;

/** Estimate: CCTP attestation from Sui, two parent-chain transactions and the PATH delivery. */
export const ESTIMATED_DURATION_SECONDS = 10 * 60;

/** How far below the quoted swap output the minimum is set when the request has no slippageBps. */
export const DEFAULT_SLIPPAGE_BPS = 50;

/** USDC and USDG both use 6 decimals on every chain of this route. */
export const STABLECOIN_DECIMALS = 6;

export const QUOTE_TTL_SECONDS = 5 * 60;

/**
 * Gas the keeper spends on the parent chain per transfer, measured on Ethereum: the mint into the
 * forwarder (a real transaction) plus deployAndForward (on a fork), rounded up.
 */
export const FORWARD_GAS = 1_100_000n;
/** The reverse keeper also pays a mint on Sui. It costs about a cent, which the margin covers. */
export const REVERSE_GAS = 1_150_000n;

/** Added to the gas cost, because the keeper acts minutes after the fee was fixed. */
export const KEEPER_FEE_MARGIN_BPS = 5_000;
