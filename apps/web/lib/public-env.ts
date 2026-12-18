import { parsePublicEnv } from "@flux/config/public";

// Next.js only inlines NEXT_PUBLIC_* when written out in full (process.env.NAME),
// so each variable is read explicitly here. This file holds no secrets.
export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_FLUX_NETWORK: process.env.NEXT_PUBLIC_FLUX_NETWORK,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SUI_EXPLORER_URL: process.env.NEXT_PUBLIC_SUI_EXPLORER_URL,
  NEXT_PUBLIC_RH_EXPLORER_URL: process.env.NEXT_PUBLIC_RH_EXPLORER_URL,
});
