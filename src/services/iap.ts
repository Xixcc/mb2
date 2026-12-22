import type { SaveData } from '../meta/save';

export type ProductId = 'remove_ads' | 'starter_pack' | 'coins_small' | 'coins_large';

export const PRODUCTS: readonly { id: ProductId; coins: number }[] = [
  { id: 'remove_ads', coins: 0 },
  { id: 'starter_pack', coins: 500 },
  { id: 'coins_small', coins: 500 },
  { id: 'coins_large', coins: 3000 },
];

export function grantProduct(save: SaveData, id: ProductId): void {
  const product = PRODUCTS.find((p) => p.id === id)!;
  save.coins += product.coins;
  if (id === 'remove_ads') save.removeAds = true;
  if (id === 'starter_pack' && !save.owned.includes('altin')) save.owned.push('altin');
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
