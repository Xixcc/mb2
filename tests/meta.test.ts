import { addFriends, claimAchievement, claimChest } from '../src/meta/goals';
import { describe, expect, it } from 'vitest';
import { VENUES, perksFor } from '../src/meta/catalog';
import { applyShift, buyOrSelectAwning, buyUpgrade, claimGift, claimMission, fillMissions, giftState, moveVenue } from '../src/meta/progress';
import { defaultSave, parseSave } from '../src/meta/save';
import { shouldShowInterstitial, type AdContext } from '../src/services/adPolicy';
import { grantProduct } from '../src/services/iap';

const shift = { earned: 300, served: 16, fastServes: 3, fevers: 1, won: true, endless: false, today: '2026-12-22', day: 1, crispy: 0 };

describe('ilerleme', () => {
  it('kazanılan gün jetonu, günü ve görevleri ilerletir', () => {
    const save = defaultSave();
    fillMissions(save);
    applyShift(save, shift);
    expect(save.day).toBe(2);
    expect(save.coins).toBe(300);
    expect(claimMission(save, 0)).toBe(true);
    expect(claimMission(save, 1)).toBe(false);
    expect(save.coins).toBe(340);
  });

  it('kaybedilen gün tekrar oynanır; gece mesaisi rekor tutar', () => {
    const save = defaultSave();
    applyShift(save, { ...shift, won: false });
    expect(save.day).toBe(1);
    expect(applyShift(save, { ...shift, endless: true, won: false }).newBest).toBe(true);
    expect(save.nightBest).toBe(300);
  });

  it('yükseltme alınır ve etkisi hesaplanır', () => {
    const save = defaultSave();
    expect(buyUpgrade(save, 'heart')).toBe(false);
    save.coins = 1000;
    expect(buyUpgrade(save, 'heart')).toBe(true);
    expect(buyUpgrade(save, 'heart')).toBe(false);
    expect(save.coins).toBe(500);
    expect(perksFor(save.upgrades).extraHearts).toBe(1);
  });

  it('premium tente jetonla alınamaz', () => {
    const save = defaultSave();
    save.coins = 9999;
    expect(buyOrSelectAwning(save, 'altin')).toBe(false);
    expect(buyOrSelectAwning(save, 'mavi')).toBe(true);
    grantProduct(save, 'starter_pack');
    expect(buyOrSelectAwning(save, 'altin')).toBe(true);
  });

  it('günlük hediye günde bir kez', () => {
    const save = defaultSave();
    expect(claimGift(save, new Date(2026, 11, 22))).toBe(20);
    expect(claimGift(save, new Date(2026, 11, 22))).toBe(0);
    expect(giftState(save, new Date(2026, 11, 23)).day).toBe(1);
  });

  it('bozuk kayıt varsayılana döner', () => {
    expect(parseSave('{bozuk')).toEqual(defaultSave());
    expect(parseSave('{"coins":"çok","day":4,"owned":{}}')).toEqual({ ...defaultSave(), day: 4 });
  });
});

describe('reklam politikası', () => {
  const ok: AdContext = { totalRuns: 10, runsSinceAd: 3, msSinceAd: 100_000, runSeconds: 30, removeAds: false, watchedRewarded: false };

  it('koşullar uygunsa gösterir', () => expect(shouldShowInterstitial(ok)).toBe(true));

  it.each<Partial<AdContext>>([
    { totalRuns: 2 }, { runsSinceAd: 2 }, { msSinceAd: 30_000 }, { runSeconds: 3 }, { removeAds: true }, { watchedRewarded: true },
  ])('göstermez: %o', (change) => expect(shouldShowInterstitial({ ...ok, ...change })).toBe(false));
});

describe('mekân', () => {
  it('sırayla, gün ve jeton yeterse taşınılır; kazanç ve sabır artar', () => {
    const save = defaultSave();
    save.coins = 10000;
    expect(moveVenue(save)).toBe(false);
    save.day = 4;
    expect(moveVenue(save)).toBe(true);
    expect(save.venue).toBe(1);
    expect(save.coins).toBe(10000 - VENUES[1].price);
    expect(moveVenue(save)).toBe(false);
    expect(perksFor({}, 3).tipBonus).toBeGreaterThan(perksFor({}, 1).tipBonus);
    expect(parseSave(JSON.stringify(save)).venue).toBe(1);
  });
});

describe('yıldız, sandık, müdavim, başarım', () => {
  it('eski günü tekrar oynamak günü ilerletmez', () => {
    const save = defaultSave();
    save.day = 5;
    applyShift(save, { ...shift, day: 2 });
    expect(save.day).toBe(5);
    applyShift(save, { ...shift, day: 5 });
    expect(save.day).toBe(6);
    expect(save.stats.served).toBe(32);
  });

  it('sandık yıldız yetince bir kez açılır', () => {
    const save = defaultSave();
    save.stars = { 1: 3, 2: 3 };
    expect(claimChest(save)).toBe(0);
    save.stars[3] = 3;
    expect(claimChest(save)).toBe(150);
    expect(claimChest(save)).toBe(0);
  });

  it('dostluk seviyesi ödülü bir kez verir', () => {
    const save = defaultSave();
    expect(addFriends(save, { kedi: 5 })).toEqual([]);
    expect(addFriends(save, { kedi: 30 }).map((u) => u.level)).toEqual([1, 2]);
    expect(save.coins).toBe(210);
    expect(addFriends(save, { kedi: 1 })).toEqual([]);
  });

  it('başarım basamak basamak alınır', () => {
    const save = defaultSave();
    save.stats = { served: 60 };
    expect(claimAchievement(save, 'served')).toBe(true);
    expect(claimAchievement(save, 'served')).toBe(false);
    expect(parseSave(JSON.stringify(save)).achieved.served).toBe(1);
  });
});
