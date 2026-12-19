import type { AbiParameter } from "viem";

// Minimal ABIs for the contracts this provider and its keeper call.

const feeComponents = [
  { name: "keeperFee", type: "uint256" },
  { name: "feeRecipient", type: "address" },
] as const;

/** The factory functions, which differ between versions only in the terms they take. */
function factoryAbi<const Terms extends AbiParameter>(terms: Terms) {
  return [
    {
      type: "function",
      name: "predict",
      stateMutability: "view",
      inputs: [terms],
      outputs: [{ name: "", type: "address" }],
    },
    {
      type: "function",
      name: "deploy",
      stateMutability: "nonpayable",
      inputs: [terms],
      outputs: [{ name: "forwarder", type: "address" }],
    },
    {
      type: "function",
      name: "deployAndForward",
      stateMutability: "nonpayable",
      inputs: [terms],
      outputs: [],
    },
  ] as const;
}

const transferComponents = [
  { name: "recipient", type: "address" },
  { name: "refundRecipient", type: "address" },
  { name: "refundAfter", type: "uint256" },
  { name: "minOutput", type: "uint256" },
] as const;

const reverseTransferComponents = [
  { name: "suiRecipient", type: "bytes32" },
  { name: "refundRecipient", type: "address" },
  { name: "refundAfter", type: "uint256" },
  { name: "minOutput", type: "uint256" },
] as const;

const transferId = { name: "transferId", type: "bytes32" } as const;

export const forwarderFactoryAbi = factoryAbi({
  type: "tuple",
  name: "t",
  components: [...transferComponents, ...feeComponents, transferId],
});

/** Factories from before the keeper fee. */
export const legacyForwarderFactoryAbi = factoryAbi({
  type: "tuple",
  name: "t",
  components: [...transferComponents, transferId],
});

export const reverseForwarderFactoryAbi = factoryAbi({
  type: "tuple",
  name: "t",
  components: [...reverseTransferComponents, ...feeComponents, transferId],
});

export const legacyReverseForwarderFactoryAbi = factoryAbi({
  type: "tuple",
  name: "t",
  components: [...reverseTransferComponents, transferId],
});

export const messageTransmitterV2Abi = [
  {
    type: "function",
    name: "usedNonces",
    stateMutability: "view",
    inputs: [{ name: "nonce", type: "bytes32" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "receiveMessage",
    stateMutability: "nonpayable",
    inputs: [
      { name: "message", type: "bytes" },
      { name: "attestation", type: "bytes" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
] as const;

export const forwarderAbi = [
  { type: "function", name: "refund", stateMutability: "nonpayable", inputs: [], outputs: [] },
] as const;

/** How a reverse forwarder ends: its USDG left either as a burn to Sui or as a refund. */
export const reverseForwarderEventsAbi = [
  {
    type: "event",
    name: "Forwarded",
    inputs: [
      { name: "usdgIn", type: "uint256", indexed: false },
      { name: "usdcOut", type: "uint256", indexed: false },
      { name: "suiRecipient", type: "bytes32", indexed: true },
    ],
  },
  {
    type: "event",
    name: "Refunded",
    inputs: [
      { name: "amount", type: "uint256", indexed: false },
      { name: "refundRecipient", type: "address", indexed: true },
    ],
  },
] as const;

export const quoterV2Abi = [
  {
    type: "function",
    name: "quoteExactInputSingle",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "tuple",
        name: "params",
        components: [
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "amountIn", type: "uint256" },
          { name: "fee", type: "uint24" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
      },
    ],
    outputs: [
      { name: "amountOut", type: "uint256" },
      { name: "sqrtPriceX96After", type: "uint160" },
      { name: "initializedTicksCrossed", type: "uint32" },
      { name: "gasEstimate", type: "uint256" },
    ],
  },
] as const;

/** Paxos PATH messenger, the same contract on the parent chain and on Robinhood Chain. */
export const pathMessengerAbi = [
  {
    type: "function",
    name: "sendTo",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "destinationChainId", type: "uint16" },
      { name: "destinationAddress", type: "bytes32" },
      { name: "features", type: "uint64" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "completeSend",
    stateMutability: "nonpayable",
    inputs: [
      { name: "borshAttestation", type: "bytes" },
      { name: "witnessSignature", type: "bytes" },
      { name: "attestorSignature", type: "bytes" },
      { name: "mintAmount", type: "uint128" },
      { name: "expirationTimestamp", type: "uint64" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "usedNonces",
    stateMutability: "view",
    inputs: [{ name: "nonce", type: "bytes16" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "burnsPaused",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "getRemainingOutbound",
    stateMutability: "view",
    inputs: [
      { name: "destinationChainId", type: "uint16" },
      { name: "assetDomainId", type: "uint32" },
      { name: "timestamp", type: "uint256" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "event",
    name: "CrossChainSendInitiated",
    inputs: [
      { name: "sourceChainId", type: "uint16", indexed: false },
      { name: "burnNonce", type: "uint64", indexed: false },
      { name: "sender", type: "address", indexed: true },
      { name: "destinationChainId", type: "uint16", indexed: false },
      { name: "destinationAddress", type: "bytes32", indexed: false },
      { name: "assetDomainId", type: "uint32", indexed: false },
      { name: "canonicalAmount", type: "uint128", indexed: false },
      { name: "instructionIndex", type: "uint32", indexed: false },
      { name: "features", type: "uint64", indexed: false },
      { name: "nonce", type: "bytes16", indexed: false },
      { name: "receipt", type: "bytes32", indexed: true },
    ],
  },
  {
    type: "event",
    name: "CrossChainSendCompleted",
    inputs: [
      { name: "receipt", type: "bytes32", indexed: true },
      { name: "nonce", type: "bytes16", indexed: false },
      { name: "recipient", type: "address", indexed: true },
      { name: "token", type: "address", indexed: false },
      { name: "nativeAmount", type: "uint256", indexed: false },
    ],
  },
] as const;
