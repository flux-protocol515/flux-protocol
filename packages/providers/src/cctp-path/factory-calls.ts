import { encodeFunctionData, type Address, type Hex } from "viem";
import {
  forwarderFactoryAbi,
  legacyForwarderFactoryAbi,
  legacyReverseForwarderFactoryAbi,
  reverseForwarderFactoryAbi,
} from "./abi";
import type { LegacyFactories } from "./legacy-factories";
import type { LegacyReverseTerms, ReverseTerms } from "./reverse";
import type { ForwarderTerms, LegacyForwarderTerms } from "./terms";

export type FactoryFunction = "predict" | "deploy" | "deployAndForward";

/** A call to the factory that a transfer was quoted with. */
export type FactoryCall = { to: Address; data: Hex };

export type Factories = { legacyFactories: LegacyFactories; forwarderFactory: Address };

/**
 * Terms without a keeper fee come from the factories that were live before the fee existed.
 * A forwarder address only exists on its own factory, so those transfers must go back there.
 */
export function forwarderFactoryCall(
  { legacyFactories, forwarderFactory }: Factories,
  functionName: FactoryFunction,
  terms: ForwarderTerms | LegacyForwarderTerms,
): FactoryCall {
  if ("keeperFee" in terms)
    return {
      to: forwarderFactory,
      data: encodeFunctionData({ abi: forwarderFactoryAbi, functionName, args: [terms] }),
    };
  return {
    to: legacyFactories.forwarder,
    data: encodeFunctionData({ abi: legacyForwarderFactoryAbi, functionName, args: [terms] }),
  };
}

export function reverseForwarderFactoryCall(
  { legacyFactories, forwarderFactory }: Factories,
  functionName: FactoryFunction,
  terms: ReverseTerms | LegacyReverseTerms,
): FactoryCall {
  if ("keeperFee" in terms)
    return {
      to: forwarderFactory,
      data: encodeFunctionData({ abi: reverseForwarderFactoryAbi, functionName, args: [terms] }),
    };
  return {
    to: legacyFactories.reverseForwarder,
    data: encodeFunctionData({ abi: legacyReverseForwarderFactoryAbi, functionName, args: [terms] }),
  };
}
