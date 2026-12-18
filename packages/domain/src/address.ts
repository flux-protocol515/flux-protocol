import type { ChainId } from "./chains";

const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const SUI_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{64}$/;

export function isEvmAddress(value: string): boolean {
  return EVM_ADDRESS_PATTERN.test(value);
}

export function isSuiAddress(value: string): boolean {
  return SUI_ADDRESS_PATTERN.test(value);
}

const CHAIN_ADDRESS_CHECKS: Record<ChainId, (value: string) => boolean> = {
  sui: isSuiAddress,
  robinhood: isEvmAddress,
};

/** Checks an address against the format of the chain it belongs to. */
export function isAddressForChain(chain: ChainId, value: string): boolean {
  return CHAIN_ADDRESS_CHECKS[chain](value);
}
