import { describe, expect, it } from "vitest";
import { normalizeSuiAddress } from "@mysten/sui/utils";
import { DEPLOYMENTS, NETWORKS } from "@flux/domain";
import { buildBurnTransaction } from "./sui-burn";

describe.each(NETWORKS)("buildBurnTransaction on %s", (network) => {
  const deployment = DEPLOYMENTS[network];
  const { cctpSui, suiUsdcCoinType } = deployment;
  const sender = normalizeSuiAddress(cctpSui.usdcTreasury);
  const data = buildBurnTransaction(deployment, {
    sender,
    amount: 5_000_000n,
    mintRecipient: deployment.path.messenger,
  }).getData();
  const moveCalls = data.commands.flatMap((command) => (command.MoveCall ? [command.MoveCall] : []));

  it("deposits, burns and completes in Circle's order", () => {
    expect(moveCalls.map((call) => `${call.package}::${call.module}::${call.function}`)).toEqual([
      `${cctpSui.tokenMessengerMinterPackage}::deposit_for_burn::deposit_for_burn`,
      `${cctpSui.stablecoinHandlerPackage}::handler::burn`,
      `${cctpSui.tokenMessengerMinterPackage}::deposit_for_burn::complete_burn`,
    ]);
  });

  it("passes the receipt and coin from the deposit to the burn", () => {
    const deposit = data.commands.findIndex((command) => command.MoveCall?.function === "deposit_for_burn");
    expect(moveCalls[1]?.arguments.slice(1, 3)).toMatchObject([
      { NestedResult: [deposit, 0] },
      { NestedResult: [deposit, 1] },
    ]);
  });

  it("burns Circle USDC from the sender", () => {
    expect(data.sender).toBe(sender);
    expect(moveCalls[0]?.typeArguments).toEqual([suiUsdcCoinType]);
  });
});
