import { describe, expect, it } from 'vitest';
import { applyRun, buyOrSelectCat, claimGift, claimMission, fillMissions, fishToNextCat, giftState } from '../src/meta/progress';
import { defaultSave, parseSave } from '../src/meta/save';
import { shouldShowInterstitial, type AdContext } from '../src/services/adPolicy';
import { grantProduct } from '../src/services/iap';

const run = { score: 30, perfects: 12, collected: 4, fevers: 1, daily: false, day: '2026-12-22' };

describe('ilerleme', () => {
  it('koşu sonucu rekoru, parçayı ve görevleri günceller', () => {
    const save = defaultSave();
    fillMissions(save);
    expect(applyRun(save, run)).toEqual({ newBest: true, reward: 18 });
    expect(save.best).toBe(30);
    expect(claimMission(save, 0)).toBe(true); // 20 skor
    expect(claimMission(save, 1)).toBe(true); // 10 tam isabet
    expect(claimMission(save, 2)).toBe(false); // 15 parça
    expect(save.shards).toBe(18 + 40 + 30);
    expect(save.missions).toHaveLength(3);
  });

  it('günlük hediye günde bir kez, seri bozulunca baştan', () => {
    const save = defaultSave();
    expect(claimGift(save, new Date(2026, 11, 22))).toBe(20);
    expect(claimGift(save, new Date(2026, 11, 22))).toBe(0);
    expect(claimGift(save, new Date(2026, 11, 23))).toBe(30);
    expect(giftState(save, new Date(2026, 11, 26)).day).toBe(0);
  });

  it('kostüm parayla alınır; premium parça ile alınamaz', () => {
    const save = defaultSave();
    expect(buyOrSelectCat(save, 'duman')).toBe(false);
    save.shards = 5000;
    expect(buyOrSelectCat(save, 'duman')).toBe(true);
    expect(save.shards).toBe(4880);
    expect(buyOrSelectCat(save, 'astro')).toBe(false);
    grantProduct(save, 'starter_pack');
    expect(buyOrSelectCat(save, 'astro')).toBe(true);
  });

  it('sıradaki kediye kalan balığı söyler', () => {
    const save = defaultSave();
    expect(fishToNextCat(save)).toBe(120);
    save.shards = 500;
    expect(fishToNextCat(save)).toBe(0);
    save.owned = ['tekir', 'duman', 'gece', 'pamuk', 'boncuk', 'alaca', 'pasa'];
    expect(fishToNextCat(save)).toBeNull();
  });

  it('bozuk kayıt varsayılana döner', () => {
    expect(parseSave('{bozuk')).toEqual(defaultSave());
    expect(parseSave('{"shards":"çok","best":9,"owned":{}}')).toEqual({ ...defaultSave(), best: 9 });
  });
});

describe('reklam politikası', () => {
  const ok: AdContext = {
    totalRuns: 10,
    runsSinceAd: 3,
    msSinceAd: 100_000,
    runSeconds: 20,
    removeAds: false,
    watchedRewarded: false,
  };

  it('koşullar uygunsa gösterir', () => expect(shouldShowInterstitial(ok)).toBe(true));

  it.each<Partial<AdContext>>([
    { totalRuns: 3 },
    { runsSinceAd: 2 },
    { msSinceAd: 30_000 },
    { runSeconds: 3 },
    { removeAds: true },
    { watchedRewarded: true },
  ])('göstermez: %o', (change) => expect(shouldShowInterstitial({ ...ok, ...change })).toBe(false));
});
