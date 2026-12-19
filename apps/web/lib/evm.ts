import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import { isUserRejection, UncertainSubmissionError } from "./transfer-errors";

export type EvmTxPayload = {
  chainId: number;
  to: Address;
  data: Hex;
  approval?: { token: Address; spender: Address; amount: string };
};

export type EvmSigner = {
  switchChain: (chainId: number) => Promise<void>;
  sendTransaction: (tx: { to: Address; data: Hex }) => Promise<Hex>;
};

export async function sendEvmTransfer(signer: EvmSigner, rawPayload: string): Promise<Hex> {
  const { chainId, to, data, approval } = JSON.parse(rawPayload) as EvmTxPayload;
  await signer.switchChain(chainId);
  if (approval) {
    const approveData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [approval.spender, BigInt(approval.amount)],
    });
    await signer.sendTransaction({ to: approval.token, data: approveData });
  }
  try {
    return await signer.sendTransaction({ to, data });
  } catch (error) {
    if (isUserRejection(error)) throw error;
    throw new UncertainSubmissionError("robinhood");
  }
}
