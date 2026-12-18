import { describe, expect, it } from "vitest";
import { toPathTransfer } from "./path-api";

const hash = `0x${"ab".repeat(32)}`;

describe("toPathTransfer", () => {
  it("is completed only with a destination transaction", () => {
    expect(toPathTransfer({ status: "COMPLETED", destination_tx_hash: hash })).toEqual({
      state: "completed",
      destinationTxHash: hash,
    });
    expect(toPathTransfer({ status: "COMPLETED" })).toEqual({ state: "pending" });
  });

  it("keeps waiting while Paxos has not delivered", () => {
    expect(toPathTransfer({ status: "PENDING" })).toEqual({ state: "pending" });
    expect(toPathTransfer({ status: "SIGNED" })).toEqual({ state: "pending" });
  });

  it("reports why a transfer stopped", () => {
    expect(toPathTransfer({ status: "FAILED", status_details: { code: "UNABLE_TO_PROCESS" } })).toEqual({
      state: "failed",
      code: "UNABLE_TO_PROCESS",
    });
    expect(toPathTransfer({ status: "EXPIRED" })).toEqual({ state: "failed", code: "EXPIRED" });
  });
});
