import { normalizeSuiAddress } from "@mysten/sui/utils";
import { DEPLOYMENTS, NETWORKS } from "@flux/domain";
import { describe, expect, it } from "vitest";
import { buildMintTransaction } from "./sui-mint";

describe.each(NETWORKS)("buildMintTransaction on %s", (network) => {
  const deployment = DEPLOYMENTS[network];
  const { cctpSui, suiUsdcCoinType } = deployment;
  const sender = normalizeSuiAddress(cctpSui.usdcTreasury);
  const data = buildMintTransaction(deployment, {
    sender,
    message: "0x0102",
    attestation: "0x03",
  }).getData();
  const calls = data.commands.flatMap((command) => (command.MoveCall ? [command.MoveCall] : []));

  it("makes the same four calls as Circle's relayer", () => {
    expect(calls.map((call) => `${call.package}::${call.module}::${call.function}`)).toEqual([
      `${cctpSui.messageTransmitterPackage}::receive_message::receive_message`,
      `${cctpSui.tokenMessengerMinterPackage}::handle_receive_message::prepare_mint`,
      `${cctpSui.stablecoinHandlerPackage}::handler::mint`,
      `${cctpSui.tokenMessengerMinterPackage}::handle_receive_message::complete_mint`,
    ]);
  });

  it("mints Circle USDC and leaves nothing for the sender", () => {
    expect(calls[1]?.typeArguments).toEqual([suiUsdcCoinType]);
    expect(data.sender).toBe(sender);
    expect(data.commands).toHaveLength(4);
  });
});
