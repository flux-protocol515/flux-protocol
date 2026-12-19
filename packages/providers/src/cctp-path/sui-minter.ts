import { bcs } from "@mysten/sui/bcs";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { DEPLOYMENTS, type Network, type NetworkDeployment } from "@flux/domain";
import { hexToBigInt, type Hex } from "viem";
import { messageNonce } from "./cctp-message";
import { buildMintTransaction } from "./sui-mint";

export type SuiMinterConfig = { network: Network; rpcUrl: string; privateKey?: string };

export type SuiMinter = {
  /** False without a key: mints submitted by others are still found, but none are sent. */
  canMint: boolean;
  /** Digest of the transaction that minted `message`, whoever sent it. Null while not minted. */
  findMint(message: Hex): Promise<string | null>;
  mint(message: Hex, attestation: Hex): Promise<string>;
};

const isNotFound = (error: unknown) =>
  error instanceof Error && "reason" in error && error.reason === "notFound";

/** Circle records each received message once, so the record's transaction is the mint itself. */
async function findMint(client: SuiGrpcClient, deployment: NetworkDeployment, message: Hex) {
  const nonce = bcs
    .u256()
    .serialize(hexToBigInt(messageNonce(message)))
    .toBytes();
  try {
    const { dynamicField } = await client.getDynamicField({
      parentId: deployment.cctpSui.usedNoncesTable,
      name: { type: "u256", bcs: nonce },
    });
    return dynamicField.previousTransaction;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export function createSuiMinter({ network, rpcUrl, privateKey }: SuiMinterConfig): SuiMinter {
  const client = new SuiGrpcClient({ network, baseUrl: rpcUrl });
  const deployment = DEPLOYMENTS[network];
  const signer = privateKey ? Ed25519Keypair.fromSecretKey(privateKey) : null;
  return {
    canMint: signer !== null,
    findMint: (message) => findMint(client, deployment, message),
    async mint(message, attestation) {
      if (!signer) throw new Error("The Sui keeper key is not configured");
      const transaction = buildMintTransaction(deployment, {
        sender: signer.toSuiAddress(),
        message,
        attestation,
      });
      const result = await client.signAndExecuteTransaction({ transaction, signer });
      if (result.$kind === "FailedTransaction")
        throw new Error(`Sui mint failed: ${result.FailedTransaction.digest}`);
      await client.waitForTransaction({ digest: result.Transaction.digest });
      return result.Transaction.digest;
    },
  };
}
