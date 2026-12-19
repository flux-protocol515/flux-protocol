import { Transaction, type TransactionArgument } from "@mysten/sui/transactions";
import { SUI_CLOCK_OBJECT_ID } from "@mysten/sui/utils";
import type { NetworkDeployment } from "@flux/domain";
import { hexToBytes, type Hex } from "viem";
import { SUI_DENY_LIST_ID } from "./constants";

export type MintParams = { sender: string; message: Hex; attestation: Hex };

/** Checks Circle's signatures, marks the message as used and returns a mint receipt. */
function addReceiveMessage(tx: Transaction, deployment: NetworkDeployment, params: MintParams) {
  const { cctpSui, suiUsdcCoinType } = deployment;
  const received = tx.moveCall({
    target: `${cctpSui.messageTransmitterPackage}::receive_message::receive_message`,
    arguments: [
      tx.pure.vector("u8", hexToBytes(params.message)),
      tx.pure.vector("u8", hexToBytes(params.attestation)),
      tx.object(cctpSui.messageTransmitterState),
    ],
  });
  return tx.moveCall({
    target: `${cctpSui.tokenMessengerMinterPackage}::handle_receive_message::prepare_mint`,
    typeArguments: [suiUsdcCoinType],
    arguments: [received, tx.object(cctpSui.tokenMessengerMinterState), tx.object(SUI_CLOCK_OBJECT_ID)],
  });
}

function addMint(tx: Transaction, { cctpSui }: NetworkDeployment, mintReceipt: TransactionArgument) {
  return tx.moveCall({
    target: `${cctpSui.stablecoinHandlerPackage}::handler::mint`,
    arguments: [
      tx.object(cctpSui.stablecoinHandlerState),
      mintReceipt,
      tx.object(cctpSui.tokenMessengerMinterState),
      tx.object(cctpSui.usdcTreasury),
      tx.object(SUI_DENY_LIST_ID),
    ],
  });
}

/**
 * Mints an attested CCTP V2 burn on Sui. The USDC goes to the recipient inside the message,
 * never to the sender, who only pays gas. Same four calls as Circle's own relayer.
 */
export function buildMintTransaction(deployment: NetworkDeployment, params: MintParams): Transaction {
  const { cctpSui, suiUsdcCoinType } = deployment;
  const tx = new Transaction();
  tx.setSender(params.sender);
  const ticket = addMint(tx, deployment, addReceiveMessage(tx, deployment, params));
  tx.moveCall({
    target: `${cctpSui.tokenMessengerMinterPackage}::handle_receive_message::complete_mint`,
    typeArguments: [suiUsdcCoinType, `${cctpSui.stablecoinHandlerPackage}::handler::Auth`],
    arguments: [
      ticket,
      tx.object(cctpSui.tokenMessengerMinterState),
      tx.object(cctpSui.messageTransmitterState),
    ],
  });
  return tx;
}
