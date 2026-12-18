import { loadApiEnv } from "@flux/config/server";
import {
  createAssetsRepository,
  createDbClient,
  createProvidersRepository,
  createRoutesRepository,
  type DbClient,
} from "@flux/db";
import { createProvidersFromEnv, type CapabilityAsset, type CrossChainProvider } from "@flux/providers";

// Registers every configured provider, its assets and its routes in the database of the
// current network, using the addresses the adapter reads from chain. Safe to re-run.
// Usage: npm run routes:sync:testnet

const toAssetRow = (asset: CapabilityAsset) => ({
  chain: asset.chain,
  symbol: asset.symbol,
  token_address: asset.tokenAddress,
  decimals: asset.decimals,
  is_enabled: true,
});

async function syncProvider(db: DbClient, adapter: CrossChainProvider) {
  const capabilities = await adapter.getCapabilities();
  const assets = createAssetsRepository(db);
  const routes = createRoutesRepository(db);
  await createProvidersRepository(db).upsert({
    id: adapter.id,
    name: capabilities.providerName,
    is_enabled: true,
  });
  for (const { source, destination } of capabilities.routes) {
    await assets.upsert(toAssetRow(source));
    await assets.upsert(toAssetRow(destination));
    await routes.upsert({
      provider_id: adapter.id,
      source_chain: source.chain,
      source_asset: source.tokenAddress,
      destination_chain: destination.chain,
      destination_asset: destination.tokenAddress,
      is_enabled: true,
    });
    console.error(
      `${adapter.id}: ${source.chain}/${source.symbol} -> ${destination.chain}/${destination.tokenAddress}`,
    );
  }
}

async function main() {
  const env = loadApiEnv();
  const adapters = createProvidersFromEnv(env);
  if (adapters.length === 0)
    throw new Error(
      "No provider is configured. Check SUI_RPC_URL, PARENT_CHAIN_RPC_URL and FORWARDER_FACTORY_ADDRESS.",
    );
  const db = createDbClient(env);
  for (const adapter of adapters) await syncProvider(db, adapter);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
