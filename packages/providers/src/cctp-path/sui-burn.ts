import { coinWithBalance, Transaction, type TransactionResult } from "@mysten/sui/transactions";
import { CCTP_DOMAINS, type NetworkDeployment } from "@flux/domain";
import { pad, type Address } from "viem";
import { STANDARD_FINALITY_THRESHOLD, STANDARD_TRANSFER_MAX_FEE, SUI_DENY_LIST_ID } from "./constants";

export type BurnParams = { sender: string; amount: bigint; mintRecipient: Address };

/** Picks one return value of a Move call. */
function resultAt(result: TransactionResult, index: number) {
  const value = result[index];
  if (!value) throw new Error(`Move call has no result at index ${index}`);
  return value;
}

/** CCTP V2 deposit_for_burn: returns a burn receipt and the coin to hand to the USDC handler. */
function addDepositForBurn(
  tx: Transaction,
  deployment: NetworkDeployment,
  params: BurnParams,
): TransactionResult {
  const { cctpSui, suiUsdcCoinType } = deployment;
  const coin = tx.add(coinWithBalance({ type: suiUsdcCoinType, balance: params.amount }));
  return tx.moveCall({
    target: `${cctpSui.tokenMessengerMinterPackage}::deposit_for_burn::deposit_for_burn`,
    typeArguments: [suiUsdcCoinType],
    arguments: [
      coin,
      tx.pure.u32(CCTP_DOMAINS.ethereum),
      tx.pure.address(pad(params.mintRecipient, { size: 32 })),
      tx.pure.address("0x0"),
      tx.pure.u256(STANDARD_TRANSFER_MAX_FEE),
      tx.pure.u32(STANDARD_FINALITY_THRESHOLD),
      tx.pure.vector("u8", []),
      tx.object(cctpSui.tokenMessengerMinterState),
    ],
  });
}

/**
 * Burns USDC on Sui with Circle CCTP V2 so it is minted to `mintRecipient` on the parent
 * chain. Mirrors the three-call sequence from Circle's Sui CCTP V2 reference.
 */
export function buildBurnTransaction(deployment: NetworkDeployment, params: BurnParams): Transaction {
  const { cctpSui, suiUsdcCoinType } = deployment;
  const tx = new Transaction();
  tx.setSender(params.sender);
  const deposit = addDepositForBurn(tx, deployment, params);
  const burn = tx.moveCall({
    target: `${cctpSui.stablecoinHandlerPackage}::handler::burn`,
    arguments: [
      tx.object(cctpSui.stablecoinHandlerState),
      resultAt(deposit, 0),
      resultAt(deposit, 1),
      tx.object(SUI_DENY_LIST_ID),
      tx.object(cctpSui.usdcTreasury),
    ],
  });
  tx.moveCall({
    target: `${cctpSui.tokenMessengerMinterPackage}::deposit_for_burn::complete_burn`,
    typeArguments: [suiUsdcCoinType, `${cctpSui.stablecoinHandlerPackage}::handler::Auth`],
    arguments: [
      resultAt(burn, 0),
      tx.object(cctpSui.tokenMessengerMinterState),
      tx.object(cctpSui.messageTransmitterState),
    ],
  });
  return tx;
}
