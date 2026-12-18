import { toBaseUnits } from "@flux/domain";
import type { Address, Hash, Hex } from "viem";
import { z } from "zod";
import { STABLECOIN_DECIMALS } from "./constants";

// Paxos PATH API: public, read-only, no key. Docs: docs.paxos.com/guides/path/attestation-api

export type PathTransfer =
  { state: "pending" } | { state: "failed"; code: string } | { state: "completed"; destinationTxHash: Hash };

const txHash = z.string().regex(/^0x[0-9a-fA-F]{64}$/);

const feesSchema = z.object({ forwarding_fee: z.string() });

const sendsSchema = z.object({ items: z.array(z.object({ source_tx_hash: txHash })).default([]) });

const transferSchema = z.object({
  status: z.string(),
  status_details: z.object({ code: z.string() }).optional(),
  destination_tx_hash: txHash.optional(),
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
