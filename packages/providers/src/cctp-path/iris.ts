import type { Hex } from "viem";
import { z } from "zod";

// Circle attestation service (Iris) V2: GET /v2/messages/{sourceDomain}?transactionHash=...

export type BurnAttestation =
  { state: "not_found" } | { state: "pending" } | { state: "complete"; message: Hex; attestation: Hex };

const hexBytes = z.string().regex(/^0x[0-9a-fA-F]+$/);

const responseSchema = z.object({
  messages: z.array(
    z.object({
      status: z.string(),
      message: z.string(),
      attestation: z.string(),
    }),
  ),
});

function toAttestation(body: unknown): BurnAttestation {
  const [first] = responseSchema.parse(body).messages;
  if (!first) return { state: "not_found" };
  const message = hexBytes.safeParse(first.message);
  const attestation = hexBytes.safeParse(first.attestation);
  if (first.status !== "complete" || !message.success || !attestation.success) return { state: "pending" };
  return { state: "complete", message: message.data as Hex, attestation: attestation.data as Hex };
}

export async function fetchBurnAttestation(
  irisApiUrl: string,
  sourceDomain: number,
  transactionHash: string,
): Promise<BurnAttestation> {
  const url = new URL(`/v2/messages/${sourceDomain}`, irisApiUrl);
  url.searchParams.set("transactionHash", transactionHash);
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (response.status === 404) return { state: "not_found" };
  if (!response.ok) throw new Error(`Attestation service responded with ${response.status}`);
  return toAttestation(await response.json());
}
