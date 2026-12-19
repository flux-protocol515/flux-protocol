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
      message: z.string().nullable().optional(),
      attestation: z.string().nullable().optional(),
    }),
  ),
});

type IrisMessage = z.infer<typeof responseSchema>["messages"][number];

function toCompleted({ status, message, attestation }: IrisMessage) {
  const parsed = z.tuple([hexBytes, hexBytes]).safeParse([message, attestation]);
  if (status !== "complete" || !parsed.success) return null;
  return { state: "complete", message: message as Hex, attestation: attestation as Hex } as const;
}

/** One transaction can hold several burns; `isOurs` picks the right one once messages are readable. */
export function toAttestation(
  body: unknown,
  isOurs: (message: Hex) => boolean = () => true,
): BurnAttestation {
  const { messages } = responseSchema.parse(body);
  const completed = messages.map(toCompleted);
  const ours = completed.find((burn) => burn && isOurs(burn.message));
  if (ours) return ours;
  return { state: completed.includes(null) ? "pending" : "not_found" };
}

export async function fetchBurnAttestation(
  irisApiUrl: string,
  sourceDomain: number,
  transactionHash: string,
  isOurs?: (message: Hex) => boolean,
): Promise<BurnAttestation> {
  const url = new URL(`/v2/messages/${sourceDomain}`, irisApiUrl);
  url.searchParams.set("transactionHash", transactionHash);
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (response.status === 404) return { state: "not_found" };
  if (!response.ok) throw new Error(`Attestation service responded with ${response.status}`);
  return toAttestation(await response.json(), isOurs);
}
