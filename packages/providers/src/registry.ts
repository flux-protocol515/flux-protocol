import type { CrossChainProvider } from "./types";

// Adapter registry. New providers are registered here without changing other services.
export type ProviderRegistry = {
  get(id: string): CrossChainProvider | undefined;
  list(): CrossChainProvider[];
};

export function createProviderRegistry(adapters: readonly CrossChainProvider[]): ProviderRegistry {
  const byId = new Map(adapters.map((adapter) => [adapter.id, adapter]));
  if (byId.size !== adapters.length) throw new Error("Provider ids must be unique");
  return {
    get: (id) => byId.get(id),
    list: () => [...byId.values()],
  };
}
