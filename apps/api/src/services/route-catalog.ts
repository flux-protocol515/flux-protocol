import type { RouteView } from "@flux/domain";
import type { AssetsRepository, RoutesRepository } from "@flux/db";
import { toAssetView } from "./views";

const assetKey = (chain: string, tokenAddress: string) => `${chain}:${tokenAddress.toLowerCase()}`;

/** Enabled asset pairs whose assets are both enabled, without duplicates across providers. */
export async function listTransferRoutes(deps: { routes: RoutesRepository; assets: AssetsRepository }) {
  const [routes, assets] = await Promise.all([deps.routes.listEnabled(), deps.assets.listEnabled()]);
  const byKey = new Map(
    assets.map((asset) => [assetKey(asset.chain, asset.token_address), toAssetView(asset)]),
  );
  const pairs = new Map<string, RouteView>();
  for (const route of routes) {
    const source = byKey.get(assetKey(route.source_chain, route.source_asset));
    const destination = byKey.get(assetKey(route.destination_chain, route.destination_asset));
    if (source && destination)
      pairs.set(`${source.tokenAddress}>${destination.tokenAddress}`, { source, destination });
  }
  return [...pairs.values()];
}
