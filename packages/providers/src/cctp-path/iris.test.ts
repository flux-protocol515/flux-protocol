import { describe, expect, it } from "vitest";
import { toAttestation } from "./iris";

const complete = (message: string) => ({ status: "complete", message, attestation: "0xbb" });
const pending = { status: "pending_confirmations", message: "0x", attestation: "PENDING" };

describe("toAttestation", () => {
  it("picks our burn when a transaction holds several", () => {
    const body = { messages: [complete("0x01"), complete("0x02")] };
    expect(toAttestation(body, (message) => message === "0x02")).toMatchObject({ message: "0x02" });
  });

  it("keeps waiting while any burn is still unreadable", () => {
    const body = { messages: [complete("0x01"), pending] };
    expect(toAttestation(body, (message) => message === "0x02")).toEqual({ state: "pending" });
  });

  it("never returns a burn that is not ours", () => {
    expect(toAttestation({ messages: [complete("0x01")] }, () => false)).toEqual({ state: "not_found" });
    expect(toAttestation({ messages: [] })).toEqual({ state: "not_found" });
  });
});
