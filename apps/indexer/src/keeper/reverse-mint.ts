import { CCTP_DOMAINS } from "@flux/domain";
import { burnMessageSender, fetchBurnAttestation, type StoredReversePayload } from "@flux/providers";
import { isHex, pad, type Hash, type Hex } from "viem";
import type { Keeper } from "./keeper";
import { reverseKeeper } from "./reverse-forwarder";

export type SuiMint = { state: "attesting" } | { state: "no_signer" } | { state: "minted"; digest: string };

const isBurnedBy = (forwarder: Hex) => (message: Hex) =>
  isHex(message) && burnMessageSender(message).toLowerCase() === pad(forwarder, { size: 32 }).toLowerCase();

/**
 * Leg 3: mints the USDC on Sui once Circle attests the burn, or finds the mint someone else sent.
 * The digest always comes from Circle's record on Sui, so a result means the mint is on chain.
 */
export async function mintOnSui(
  keeper: Keeper,
  forwardTxHash: Hash,
  payload: StoredReversePayload,
): Promise<SuiMint> {
  const { suiMinter } = reverseKeeper(keeper);
  const burn = await fetchBurnAttestation(
    keeper.deployment.irisApiUrl,
    CCTP_DOMAINS.ethereum,
    forwardTxHash,
    isBurnedBy(payload.forwarder),
  );
  if (burn.state !== "complete") return { state: "attesting" };
  const earlier = await suiMinter.findMint(burn.message);
  if (earlier) return { state: "minted", digest: earlier };
  if (!suiMinter.canMint) return { state: "no_signer" };
  await suiMinter.mint(burn.message, burn.attestation);
  const digest = await suiMinter.findMint(burn.message);
  return digest ? { state: "minted", digest } : { state: "attesting" };
}
