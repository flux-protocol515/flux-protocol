import {
  encodeFunctionData,
  erc20Abi,
  parseAbi,
  parseSignature,
  type Address,
  type Hex,
} from "viem";

const permitTokenAbi = parseAbi([
  "function name() view returns (string)",
  "function nonces(address owner) view returns (uint256)",
]);

const sellRouterAbi = parseAbi([
  "function sellAndBridgeWithPermit(address stock, uint24 poolFee, uint256 stockAmount, uint256 minUsdgOut, uint32 destinationChainId, bytes32 forwarder, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256)",
]);

export type EvmPermitPayload = {
  token: Address;
  spender: Address;
  amount: string;
  poolFee: number;
  minUsdgOut: string;
  destinationChainId: number;
  forwarder: Hex;
};

export type EvmTxPayload = {
  chainId: number;
  to: Address;
  data: Hex;
  approval?: { token: Address; spender: Address; amount: string };
  permit?: EvmPermitPayload;
};

export type EvmSigner = {
  owner?: Address;
  switchChain: (chainId: number) => Promise<void>;
  sendTransaction: (tx: { to: Address; data: Hex }) => Promise<Hex>;
  readContract?: (params: {
    address: Address;
    abi: typeof permitTokenAbi;
    functionName: "name" | "nonces";
    args?: readonly [Address];
  }) => Promise<string | bigint>;
  signTypedData?: (params: {
    domain: { name: string; version: string; chainId: number; verifyingContract: Address };
    types: {
      Permit: readonly [
        { name: "owner"; type: "address" },
        { name: "spender"; type: "address" },
        { name: "value"; type: "uint256" },
        { name: "nonce"; type: "uint256" },
        { name: "deadline"; type: "uint256" },
      ];
    };
    primaryType: "Permit";
    message: { owner: Address; spender: Address; value: bigint; nonce: bigint; deadline: bigint };
  }) => Promise<Hex>;
};

async function tryPermitCall(
  signer: EvmSigner,
  chainId: number,
  to: Address,
  permit: EvmPermitPayload,
): Promise<Hex | null> {
  if (!signer.owner || !signer.readContract || !signer.signTypedData) return null;
  try {
    const [name, nonce] = await Promise.all([
      signer.readContract({ address: permit.token, abi: permitTokenAbi, functionName: "name" }),
      signer.readContract({
        address: permit.token,
        abi: permitTokenAbi,
        functionName: "nonces",
        args: [signer.owner],
      }),
    ]);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);
    const sigHex = await signer.signTypedData({
      domain: { name: String(name), version: "1", chainId, verifyingContract: permit.token },
      types: {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" },
        ],
      },
      primaryType: "Permit",
      message: {
        owner: signer.owner,
        spender: permit.spender,
        value: BigInt(permit.amount),
        nonce: BigInt(nonce),
        deadline,
      },
    });
    const { v, r, s } = parseSignature(sigHex);
    const permitData = encodeFunctionData({
      abi: sellRouterAbi,
      functionName: "sellAndBridgeWithPermit",
      args: [
        permit.token,
        permit.poolFee,
        BigInt(permit.amount),
        BigInt(permit.minUsdgOut),
        permit.destinationChainId,
        permit.forwarder,
        deadline,
        Number(v ?? 27n),
        r,
        s,
      ],
    });
    return await signer.sendTransaction({ to, data: permitData });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (/reject|denied|cancel/i.test(msg)) throw error;
    return null;
  }
}

export async function sendEvmTransfer(signer: EvmSigner, rawPayload: string): Promise<Hex> {
  const { chainId, to, data, approval, permit } = JSON.parse(rawPayload) as EvmTxPayload;
  await signer.switchChain(chainId);
  if (permit) {
    const txHash = await tryPermitCall(signer, chainId, to, permit);
    if (txHash) return txHash;
  }
  if (approval) {
    const approveData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [approval.spender, BigInt(approval.amount)],
    });
    await signer.sendTransaction({ to: approval.token, data: approveData });
  }
  return signer.sendTransaction({ to, data });
}
