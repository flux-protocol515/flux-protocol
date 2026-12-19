import { toBaseUnits } from "@flux/domain";
import type { Address, Hash, Hex } from "viem";
import { z } from "zod";
import { STABLECOIN_DECIMALS } from "./constants";

// Paxos PATH API: public, read-only, no key. Docs: docs.paxos.com/guides/path/attestation-api

export type PathTransfer =
  { state: "pending" } | { state: "failed"; code: string } | { state: "completed"; destinationTxHash: Hash };

/** Everything `completeSend` needs. Paxos signs the amount and the deadline, so neither may change. */
export type PathMint = {
  witnessPayload: Hex;
  witnessSignature: Hex;
  authorizerSignature: Hex;
  mintAmount: bigint;
  /** Unix seconds after which the messenger rejects the mint for good. */
  expiresAt: bigint;
};

const txHash = z.string().regex(/^0x[0-9a-fA-F]{64}$/);

const feesSchema = z.object({ forwarding_fee: z.string() });

const sendsSchema = z.object({ items: z.array(z.object({ source_tx_hash: txHash })).default([]) });

const transferSchema = z.object({
  status: z.string(),
  status_details: z.object({ code: z.string() }).optional(),
  destination_tx_hash: txHash.optional(),
});

const hexBytes = z
  .string()
  .regex(/^0x[0-9a-fA-F]+$/)
  .transform((value) => value as Hex);

const signedSchema = z.object({
  status: z.literal("SIGNED"),
  witness_payload: hexBytes,
  witness_signature: hexBytes,
  authorization: z.object({
    authorizer_signature: hexBytes,
    mint_amount: z.string(),
    expires_at: z.iso.datetime({ offset: true }),
  }),
});

async function getJson(apiUrl: string, path: string, query: Record<string, string> = {}): Promise<unknown> {
  const url = new URL(`/v2/cross-chain/${path}`, apiUrl);
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`PATH API responded with ${response.status}`);
  return response.json();
}

/** Flat USDG fee, in base units, that Paxos deducts when it delivers on `network`. */
export async function fetchDeliveryFee(apiUrl: string, network: string): Promise<bigint> {
  const body = await getJson(apiUrl, "fees", { destination_network: network, asset: "USDG" });
  if (body === null) throw new Error(`PATH does not deliver USDG to ${network}`);
  const fee = toBaseUnits(feesSchema.parse(body).forwarding_fee, STABLECOIN_DECIMALS);
  if (fee === null) throw new Error("PATH returned a malformed fee");
  return BigInt(fee);
}

export function toPathTransfer(body: unknown): PathTransfer {
  const { status, status_details: details, destination_tx_hash: hash } = transferSchema.parse(body);
  if (status === "FAILED" || status === "EXPIRED") return { state: "failed", code: details?.code ?? status };
  if (status === "COMPLETED" && hash) return { state: "completed", destinationTxHash: hash as Hash };
  return { state: "pending" };
}

/** The signed mint, or null when the transfer is not waiting for one (pending, minted, failed). */
export function toPathMint(body: unknown): PathMint | null {
  const signed = signedSchema.safeParse(body);
  if (!signed.success) return null;
  const { witness_payload, witness_signature, authorization } = signed.data;
  const mintAmount = toBaseUnits(authorization.mint_amount, STABLECOIN_DECIMALS);
  if (mintAmount === null) throw new Error("PATH returned a malformed mint amount");
  return {
    witnessPayload: witness_payload,
    witnessSignature: witness_signature,
    authorizerSignature: authorization.authorizer_signature,
    mintAmount: BigInt(mintAmount),
    expiresAt: BigInt(Math.floor(Date.parse(authorization.expires_at) / 1000)),
  };
}

export type PathAttestation = { transfer: PathTransfer; mint: PathMint | null };

/** Progress of one PATH burn together with the signed mint, for transfers FLUX delivers itself. */
export async function fetchPathAttestation(apiUrl: string, receipt: Hex): Promise<PathAttestation> {
  const body = await getJson(apiUrl, `attestations/${receipt}`);
  return body === null
    ? { transfer: { state: "pending" }, mint: null }
    : { transfer: toPathTransfer(body), mint: toPathMint(body) };
}

/** Progress of one PATH burn. A burn Paxos has not recorded yet is pending. */
export async function fetchPathTransfer(apiUrl: string, receipt: Hex): Promise<PathTransfer> {
  const body = await getJson(apiUrl, `attestations/${receipt}`);
  return body === null ? { state: "pending" } : toPathTransfer(body);
}

/** Parent-chain transaction of the newest PATH burn made by `sender`, if Paxos has recorded one. */
export async function fetchLastPathSend(apiUrl: string, sender: Address): Promise<Hash | null> {
  const body = await getJson(apiUrl, `transfers/${sender}`, { limit: "1" });
  const [last] = sendsSchema.parse(body ?? {}).items;
  return last ? (last.source_tx_hash as Hash) : null;
}
