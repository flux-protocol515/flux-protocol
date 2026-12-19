import { slice, type Hex } from "viem";

// Byte positions in a CCTP V2 burn message. Source: developers.circle.com/cctp/technical-guide

const NONCE_START = 12;
const BODY_START = 148;
const BODY_SENDER_START = BODY_START + 100;
const WORD = 32;

export function messageNonce(message: Hex): Hex {
  return slice(message, NONCE_START, NONCE_START + WORD);
}

/** The account that burned the USDC, as 32 bytes. */
export function burnMessageSender(message: Hex): Hex {
  return slice(message, BODY_SENDER_START, BODY_SENDER_START + WORD);
}
