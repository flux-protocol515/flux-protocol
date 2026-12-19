import type { Network } from "@flux/domain";
import type { Address } from "viem";

export type LegacyFactories = { forwarder: Address; reverseForwarder: Address };

/** Factories from before the keeper fee. New quotes never use them; open transfers still do. */
export const LEGACY_FACTORIES: Record<Network, LegacyFactories> = {
  testnet: {
    forwarder: "0x01AEd3EddC90e7BC097730cd67BeEE1826DdF227",
    reverseForwarder: "0x1F2C89D05c54b07aeDF82dE7a6ED62952c1a303a",
  },
  mainnet: {
    forwarder: "0x5d0db04eb004bb5220629b8bb1cefbecf092be0c",
    reverseForwarder: "0x93030D3077a68b92C0411673Fb09b0403D0F32fE",
  },
};
