import { describe, expect, it } from 'vitest';
import { defaultSave } from '../src/meta/save';
import { PlayStore, grantProduct, type Billing, type Grant } from '../src/services/iap';

function setup(owned: { productIdentifier: string; purchaseState: string; isAcknowledged: boolean }[] = []) {
  const log: string[] = [];
  const save = defaultSave();
  const grant: Grant = async (id, fresh) => {
    grantProduct(save, id, fresh);
    log.push(`grant ${id}`);
  };
  const billing: Billing = {
    isBillingSupported: async () => ({ isBillingSupported: true }),
    getProducts: async () => ({ products: [{ identifier: 'coins_small', priceString: '₺39,99' }] }),
    getPurchases: async () => ({ purchases: owned.map((p) => ({ ...p, purchaseToken: p.productIdentifier })) }),
    purchaseProduct: async ({ productIdentifier }) => ({ productIdentifier, purchaseToken: 't', purchaseState: '1' }),
    consumePurchase: async () => void log.push('consume'),
    acknowledgePurchase: async () => void log.push('ack'),
  };
  return { store: new PlayStore(billing), billing, save, grant, log };
}

describe('Play satın alma', () => {
  it('jeton paketi önce teslim edilir, sonra tüketilir', async () => {
    const { store, save, grant, log } = setup();
    expect(await store.purchase('coins_small', grant)).toBe(true);
    expect(save.coins).toBe(500);
    expect(log).toEqual(['grant coins_small', 'consume']);
  });

  it('açılışta eski satın alma geri gelir, jeton tekrar verilmez', async () => {
    const { store, save, grant, log } = setup([
      { productIdentifier: 'remove_ads', purchaseState: '1', isAcknowledged: true },
      { productIdentifier: 'starter_pack', purchaseState: '1', isAcknowledged: true },
    ]);
    await store.init(grant);
    expect(store.available).toBe(true);
    expect(store.prices.coins_small).toBe('₺39,99');
    expect(save.removeAds).toBe(true);
    expect(save.owned).toContain('altin');
    expect(save.coins).toBe(0);
    expect(log).not.toContain('ack');
  });

  it('yarım kalan satın alma açılışta tamamlanır', async () => {
    const { store, save, grant, log } = setup([{ productIdentifier: 'starter_pack', purchaseState: '1', isAcknowledged: false }]);
    await store.init(grant);
    expect(save.coins).toBe(500);
    expect(log).toEqual(['grant starter_pack', 'ack']);
  });

  it('bekleyen ödemede ve vazgeçmede ürün verilmez', async () => {
    const { store, billing, save, grant } = setup([{ productIdentifier: 'coins_large', purchaseState: '0', isAcknowledged: false }]);
    await store.init(grant);
    billing.purchaseProduct = async () => {
      throw new Error('cancelled');
    };
    expect(await store.purchase('coins_small', grant)).toBe(false);
    expect(save.coins).toBe(0);
  });
});
