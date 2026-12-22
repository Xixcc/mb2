import type { SaveData } from '../meta/save';

export type ProductId = 'remove_ads' | 'starter_pack' | 'shards_small' | 'shards_large';

export const PRODUCTS: readonly { id: ProductId; shards: number }[] = [
  { id: 'remove_ads', shards: 0 },
  { id: 'starter_pack', shards: 500 },
  { id: 'shards_small', shards: 300 },
  { id: 'shards_large', shards: 2000 },
];

export function grantProduct(save: SaveData, id: ProductId): void {
  const product = PRODUCTS.find((p) => p.id === id)!;
  save.shards += product.shards;
  if (id === 'remove_ads') save.removeAds = true;
  if (id === 'starter_pack' && !save.owned.includes('astro')) save.owned.push('astro');
}

export interface Store {
  available: boolean;
  purchase(id: ProductId): Promise<boolean>;
}

/**
 * Gerçek satın alma henüz bağlı değil (docs/MONETIZATION.md, "Uygulama içi satın alma").
 * Simülasyon yalnızca geliştirme sunucusunda ve test sayfasında çalışır; yayın derlemesinde hiçbir şey verilmez.
 */
export function createStore(): Store {
  if (import.meta.env.DEV || import.meta.env.MODE === 'playtest') return { available: true, purchase: async () => true };
  return { available: false, purchase: async () => false };
}
