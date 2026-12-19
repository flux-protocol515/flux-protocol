import { z } from "zod";
import { networkField, optionalField, optionalUrlField, urlField } from "./fields";
import { parseEnv } from "./parse-env";

// The only env that may reach the browser. Values must be public data.
// Never add keys, tokens, or RPC URLs that contain an API key here.
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_FLUX_NETWORK: networkField,
  NEXT_PUBLIC_API_URL: urlField,
  NEXT_PUBLIC_SUI_EXPLORER_URL: optionalUrlField,
  NEXT_PUBLIC_RH_EXPLORER_URL: optionalUrlField,
  NEXT_PUBLIC_TESTNET_API_URL: optionalUrlField,
  NEXT_PUBLIC_MAINNET_API_URL: optionalUrlField,
  NEXT_PUBLIC_TESTNET_SUI_EXPLORER_URL: optionalUrlField,
  NEXT_PUBLIC_MAINNET_SUI_EXPLORER_URL: optionalUrlField,
  NEXT_PUBLIC_TESTNET_RH_EXPLORER_URL: optionalUrlField,
  NEXT_PUBLIC_MAINNET_RH_EXPLORER_URL: optionalUrlField,
  // WalletConnect uses a public project identifier in browser apps.
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: optionalField(z.string().regex(/^[a-f0-9]{32}$/i)),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  return parseEnv(publicEnvSchema, source);
}

export { EnvValidationError } from "./parse-env";
