import { describe, expect, it } from "vitest";
import { toPathTransfer, toPathMint } from "./path-api";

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

describe("toPathMint", () => {
  // Values of the mint in Sepolia transaction
  // 0x4a4cc6132157719d1b5d6b9d29fe99748d24453a9d4a41589dba763b75dba914.
  const signed = {
    status: "SIGNED",
    witness_payload:
      "0x010500010001000000000000005b0200000000000039047d5aa4211f252cb98a1a6e353b8b804a256b0000000000000000000000000000000005079ccc6e48d3beafb0962697f109e131cbb18700000000000000000000000005079ccc6e48d3beafb0962697f109e131cbb1870300000050340300000000000000000000000000",
    witness_signature:
      "0xa11001d3084dd8b256096ded6f6f733380c7bc62dd9475ce57b9e56d2c5b09286a548d9f6e93d57914541f8616bcc65932112aed3d2d6d2342a31238721d0d4b1b",
    authorization: {
      authorizer_signature:
        "0x55188abc1c24beafdebd6da17c769ab94b6397450a7695b7fe1b4b55d405afba780b32cd656df6a75e382e6f1ce5ec841154a1c9b329375924695f081d8a8a021b",
      mint_amount: "0.01",
      expires_at: "2026-12-19T14:03:05.250Z",
    },
  };

  it("converts the amount to base units and the deadline to whole seconds", () => {
    expect(toPathMint(signed)).toMatchObject({ mintAmount: 10_000n, expiresAt: 1797688985n });
  });

  it("offers no mint unless Paxos has signed one", () => {
    expect(toPathMint({ status: "PENDING" })).toBeNull();
    expect(toPathMint({ ...signed, status: "COMPLETED" })).toBeNull();
  });
});
