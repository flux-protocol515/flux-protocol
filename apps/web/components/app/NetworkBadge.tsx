import { Badge } from "@/components/ui/Badge";
import { publicEnv } from "@/lib/public-env";

/** Shows which network the app talks to, so testnet is never mistaken for mainnet. */
export function NetworkBadge() {
  const network = publicEnv.NEXT_PUBLIC_FLUX_NETWORK;
  return <Badge tone={network === "mainnet" ? "success" : "warning"}>{network}</Badge>;
}
