import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { Capacitor } from '@capacitor/core';
import type { SaveData } from '../meta/save';

export type ProductId = 'remove_ads' | 'starter_pack' | 'coins_small' | 'coins_large';

/** Play Console'da aynı kimliklerle "tek seferlik ürün" olarak tanımlanmalı. */
export const PRODUCTS: readonly { id: ProductId; coins: number; consumable: boolean }[] = [
  { id: 'remove_ads', coins: 0, consumable: false },
  { id: 'starter_pack', coins: 500, consumable: false },
  { id: 'coins_small', coins: 500, consumable: true },
  { id: 'coins_large', coins: 3000, consumable: true },
];

/** fresh=false: daha önce teslim edilmiş ürün geri yükleniyor; jeton tekrar verilmez. */
export function grantProduct(save: SaveData, id: ProductId, fresh = true): void {
  const product = PRODUCTS.find((p) => p.id === id)!;
  if (fresh) save.coins += product.coins;
  if (id === 'remove_ads') save.removeAds = true;
  if (id === 'starter_pack' && !save.owned.includes('altin')) save.owned.push('altin');
}

/** Ürünü verip kaydeder; dönmeden Google'a "teslim edildi" denmez. */
export type Grant = (id: ProductId, fresh: boolean) => Promise<void>;

export interface Store {
  available: boolean;
  /** Mağazadaki yerel fiyat yazıları. */
  prices: Partial<Record<ProductId, string>>;
  /** Fiyatları alır, yarım kalan ve eski satın almaları teslim eder. */
  init(grant: Grant): Promise<void>;
  purchase(id: ProductId, grant: Grant): Promise<boolean>;
}

interface Bought {
  productIdentifier: string;
  purchaseToken?: string;
  purchaseState?: string;
  isAcknowledged?: boolean;
}

/** Eklentinin kullandığımız kısmı; testte sahtesi verilir. */
export interface Billing {
  isBillingSupported(): Promise<{ isBillingSupported: boolean }>;
  getProducts(o: { productIdentifiers: string[]; productType: PURCHASE_TYPE }): Promise<{ products: { identifier: string; priceString: string }[] }>;
  getPurchases(o: { productType: PURCHASE_TYPE }): Promise<{ purchases: Bought[] }>;
  purchaseProduct(o: { productIdentifier: string; productType: PURCHASE_TYPE; autoAcknowledgePurchases: boolean }): Promise<Bought>;
  consumePurchase(o: { purchaseToken: string }): Promise<void>;
  acknowledgePurchase(o: { purchaseToken: string }): Promise<void>;
}

export class PlayStore implements Store {
  available = false;
  prices: Partial<Record<ProductId, string>> = {};

  constructor(private billing: Billing) {}

  async init(grant: Grant): Promise<void> {
    try {
      if (!(await this.billing.isBillingSupported()).isBillingSupported) return;
      const { products } = await this.billing.getProducts({
        productIdentifiers: PRODUCTS.map((p) => p.id),
        productType: PURCHASE_TYPE.INAPP,
      });
      for (const p of products) this.prices[p.identifier as ProductId] = p.priceString;
      this.available = products.length > 0;
      const { purchases } = await this.billing.getPurchases({ productType: PURCHASE_TYPE.INAPP });
      for (const bought of purchases) await this.settle(bought, grant);
    } catch (error) {
      console.warn('Mağaza açılamadı', error);
    }
  }

  async purchase(id: ProductId, grant: Grant): Promise<boolean> {
    try {
      const bought = await this.billing.purchaseProduct({
        productIdentifier: id,
        productType: PURCHASE_TYPE.INAPP,
        autoAcknowledgePurchases: false,
      });
      return await this.settle(bought, grant);
    } catch (error) {
      // Vazgeçme, bekleyen ödeme ya da bağlantı hatası; bekleyen ödeme sonraki açılışta teslim edilir.
      console.warn('Satın alma tamamlanmadı', error);
      return false;
    }
  }

  private async settle(bought: Bought, grant: Grant): Promise<boolean> {
    const product = PRODUCTS.find((p) => p.id === bought.productIdentifier);
    const token = bought.purchaseToken;
    // "1" = ödendi. Bekleyen (nakit vb.) ödemede ürün verilmez.
    if (!product || !token || bought.purchaseState !== '1') return false;
    const fresh = product.consumable || !bought.isAcknowledged;
    await grant(product.id, fresh);
    try {
      if (product.consumable) await this.billing.consumePurchase({ purchaseToken: token });
      else if (!bought.isAcknowledged) await this.billing.acknowledgePurchase({ purchaseToken: token });
    } catch (error) {
      console.warn('Satın alma onaylanamadı', error);
    }
    return true;
  }
}

/** Simülasyon yalnızca geliştirme sunucusunda ve test sayfasında; yayın derlemesinde Play Billing. */
export function createStore(): Store {
  if (Capacitor.isNativePlatform()) return new PlayStore(NativePurchases as unknown as Billing);
  const simulate = import.meta.env.DEV || import.meta.env.MODE === 'playtest';
  return {
    available: simulate,
    prices: {},
    init: async () => {},
    purchase: async (id, grant) => {
      if (simulate) await grant(id, true);
      return simulate;
    },
  };
}
