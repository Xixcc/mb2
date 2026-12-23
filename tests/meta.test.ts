import { botMove } from '../src/core/bot';
import { createShift, step } from '../src/core/shift';
import { UPGRADES, unlocks } from '../src/meta/catalog';
import { ACHIEVEMENTS, metGoals } from '../src/meta/goals';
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
    save.coins = 2000;
    expect(buyUpgrade(save, 'heart')).toBe(false);
    save.day = 10;
    expect(buyUpgrade(save, 'heart')).toBe(true);
    expect(buyUpgrade(save, 'heart')).toBe(false);
    expect(save.coins).toBe(800);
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
    save.day = 5;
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

/** Günleri sırayla geçen, parası yetince en ucuzu alan oyuncu. */
function progression(upTo: number): { save: ReturnType<typeof defaultSave>; allOwnedDay: number } {
  const save = defaultSave();
  fillMissions(save);
  let allOwnedDay = Infinity;
  for (let day = 1; day <= upTo; day++) {
    const s = createShift(save.day, day * 977, perksFor(save.upgrades, save.venue));
    let cooldown = 0;
    while (!s.over && s.time < 900) {
      step(s, 0.05);
      if ((cooldown -= 0.05) <= 0 && botMove(s).length) cooldown = 0.8;
    }
    s.won = true;
    applyShift(save, { earned: s.earned, served: s.served, fastServes: s.fastServes, fevers: s.fevers, crispy: s.crispy, won: true, endless: false, day: s.day, today: '' });
    save.stars[day] = metGoals(s).filter(Boolean).length;
    addFriends(save, s.faces);
    claimChest(save);
    for (let i = 0; i < 3; i++) claimMission(save, i);
    for (const a of ACHIEVEMENTS) claimAchievement(save, a.id);
    for (;;) {
      const options = [
        ...UPGRADES.map((u) => ({ price: u.prices[save.upgrades[u.id] ?? 0], buy: () => buyUpgrade(save, u.id), open: u.days[save.upgrades[u.id] ?? 0] })),
        { price: VENUES[save.venue + 1]?.price, buy: () => moveVenue(save), open: VENUES[save.venue + 1]?.day },
      ].filter((o) => o.price !== undefined && o.open! <= save.day && o.price <= save.coins);
      if (!options.length) break;
      options.sort((a, b) => a.price! - b.price!)[0].buy();
    }
    const complete = UPGRADES.every((u) => (save.upgrades[u.id] ?? 0) === u.prices.length) && save.venue === VENUES.length - 1;
    if (complete) allOwnedDay = Math.min(allOwnedDay, day);
  }
  return { save, allOwnedDay };
}

describe('ilerleme temposu', () => {
  it('açılımlar en az 30. güne kadar sürer ve arada uzun boşluk yoktur', () => {
    const days = unlocks().map((u) => u.day);
    expect(Math.max(...days)).toBeGreaterThanOrEqual(30);
    for (let i = 1; i < days.length; i++) expect(days[i] - days[i - 1]).toBeLessThanOrEqual(3);
  });

  it('her şey 35. günden önce alınamaz ama 60. güne kadar alınır', () => {
    const { allOwnedDay } = progression(60);
    console.log('her şey alındı: gün', allOwnedDay);
    expect(allOwnedDay).toBeGreaterThanOrEqual(35);
    expect(allOwnedDay).toBeLessThanOrEqual(60);
  });

  it('ilk çırak 4. günde alınabilir', () => {
    expect(progression(3).save.upgrades.cirak).toBe(1);
  });
});
