import { getActiveNetworkConfig } from "./network";

// Explorer links. Both explorers use the common /tx/<hash> path (EIP-3091 style).
const join = (base: string, path: string) => `${base.replace(/\/+$/, "")}${path}`;

export const explorerTxUrl = {
  sui: (digest: string) => join(getActiveNetworkConfig().suiExplorerUrl, `/tx/${encodeURIComponent(digest)}`),
  robinhood: (hash: string) =>
    join(getActiveNetworkConfig().rhExplorerUrl, `/tx/${encodeURIComponent(hash)}`),
};
