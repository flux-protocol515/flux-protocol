import {
  BaseError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
  getAddress,
  isAddressEqual,
  slice,
  type Address,
} from "viem";
import { stockTokenAbi } from "./abi";
import type { StocksContext } from "./context";

/** ERC-1967 slot where a beacon proxy keeps its beacon. */
const BEACON_SLOT = "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50";

export type StockToken = {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  uiMultiplier: bigint;
  isPaused: boolean;
};

/**
 * Cheap first pass: lists hold over a thousand other tokens, and only stock tokens answer this call.
 * Unlike the storage read below, these calls share requests when the client batches.
 */
export async function looksLikeStock({ robinhood }: StocksContext, address: Address): Promise<boolean> {
  try {
    return (await robinhood.readContract({ address, abi: stockTokenAbi, functionName: "uiMultiplier" })) > 0n;
  } catch (error) {
    if (isContractRefusal(error)) return false;
    throw error;
  }
}

/** The address has no such function or no code at all, as opposed to a failed connection. */
const isContractRefusal = (error: unknown) =>
  error instanceof BaseError &&
  error.walk(
    (cause) =>
      cause instanceof ContractFunctionRevertedError || cause instanceof ContractFunctionZeroDataError,
  ) !== null;

/** Anyone can copy a ticker, but only the issuer's tokens run on the issuer's beacon. */
export async function isGenuineStock({ robinhood, stocks }: StocksContext, address: Address) {
  const value = await robinhood.getStorageAt({ address, slot: BEACON_SLOT });
  return value !== undefined && isAddressEqual(slice(value, 12, 32), stocks.tokenBeacon);
}

export async function readStockToken({ robinhood }: StocksContext, address: Address): Promise<StockToken> {
  const token = { address, abi: stockTokenAbi } as const;
  const [symbol, name, decimals, uiMultiplier, isPaused] = await Promise.all([
    robinhood.readContract({ ...token, functionName: "symbol" }),
    robinhood.readContract({ ...token, functionName: "name" }),
    robinhood.readContract({ ...token, functionName: "decimals" }),
    robinhood.readContract({ ...token, functionName: "uiMultiplier" }),
    robinhood.readContract({ ...token, functionName: "paused" }),
  ]);
  return {
    address: getAddress(address),
    symbol,
    name: toDisplayName(name),
    decimals,
    uiMultiplier,
    isPaused,
  };
}

/** The issuer appends its own label to every name: "Apple • Robinhood Token". */
export function toDisplayName(name: string): string {
  return name.split("•")[0]?.trim() || name;
}
