import { describe, expect, it } from 'vitest';
import { botMove } from '../src/core/bot';
import { TUNING, dayEvent, dayPlan } from '../src/core/config';
import { perksFor } from '../src/meta/catalog';
import { goalsFor, metGoals } from '../src/meta/goals';
import {
  NO_PERKS, addItem, createShift, grillState, itemCount, revive, serve, step, tapGrill, trash, useBooster,
  type Shift,
} from '../src/core/shift';

/** `pace` saniyede bir dokunan bot. */
function play(shift: Shift, pace: number, maxSeconds = 600): void {
  let cooldown = 0;
  while (!shift.over && shift.time < maxSeconds) {
    step(shift, 0.05);
    cooldown -= 0.05;
    if (cooldown <= 0) {
      botMove(shift);
      cooldown = pace;
    }
  }
}

function waitForCustomer(shift: Shift): void {
  while (!shift.slots.some(Boolean)) step(shift, 0.05);
}

describe('mesai', () => {
  it.each([1, 2, 3, 4, 5, 7, 8, 10, 12, 15, 17, 20, 25])('gün %i insan hızında geçilebilir', (day) => {
    for (const seed of [1, 2, 3, 4]) {
      const s = createShift(day, seed);
      play(s, 0.5);
      expect(s.won).toBe(true);
      expect(s.served).toBeGreaterThanOrEqual(dayPlan(day).customers - 2);
    }
  });

  it('denge: orta hızda oyuncu son günleri de geçer, ilk gün boş geçmez', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const late = createShift(20, seed);
      play(late, 0.8);
      expect(late.won).toBe(true);
      const first = createShift(1, seed);
      play(first, 0.8);
      expect(first.time).toBeGreaterThan(18);
    }
  });

  it('çok yavaş oyuncu kaybeder; bir kez ikinci şans', () => {
    const s = createShift(8, 1);
    play(s, 6);
    expect(s.won).toBe(false);
    expect(metGoals(s)).toEqual([false, false, false]);
    expect(revive(s)).toBe(true);
    expect(s.hearts).toBe(2);
    play(s, 6);
    expect(revive(s)).toBe(false);
  });

  it('yalnızca birebir aynı sipariş kabul edilir', () => {
    const s = createShift(1, 5);
    waitForCustomer(s);
    const c = s.slots.find(Boolean)!;
    addItem(s, 'et');
    addItem(s, 'et');
    addItem(s, 'et');
    expect(serve(s)[0].type).toBe('wrong');
    expect(itemCount(s.build)).toBe(0);
    for (const [item, n] of Object.entries(c.order)) for (let i = 0; i < n!; i++) addItem(s, item as 'et');
    expect(serve(s)[0].type).toBe('served');
    expect(s.earned).toBeGreaterThan(0);
  });

  it('kilitli malzeme eklenemez', () => {
    expect(addItem(createShift(1, 1), 'ayran')).toEqual([]);
  });

  it('art arda jet servis usta modunu açar', () => {
    const s = createShift(10, 2, { ...NO_PERKS, patienceBonus: 1 });
    play(s, 0.15);
    expect(s.fevers).toBeGreaterThan(0);
  });

  it('gece mesaisi sonunda biter ve zorlaşır', () => {
    const s = createShift(1, 9, NO_PERKS, true);
    play(s, 0.7, 3000);
    expect(s.served).toBeGreaterThan(20);
    expect(s.time).toBeLessThan(600);
    expect(s.over).toBe(true);
    expect(s.day).toBeGreaterThan(3);
    expect(s.hearts).toBe(0);
    expect(TUNING.hearts).toBe(3);
  });
});

/** 3. günün ilk (garanti ızgaralı) müşterisinin siparişini tezgâhta hazırlar. */
function grillOrder(): Shift {
  const s = createShift(3, 11);
  waitForCustomer(s);
  const c = s.slots.find(Boolean)!;
  for (const [item, n] of Object.entries(c.order)) for (let i = 0; i < n!; i++) addItem(s, item as 'et');
  return s;
}

function wait(s: Shift, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) step(s, 0.05);
}

describe('ızgara', () => {
  it('çiğ alınamaz, zamanında alınınca çıtır servis', () => {
    const s = grillOrder();
    expect(serve(s)[0].type).toBe('grill');
    expect(tapGrill(s, 0)[0].type).toBe('raw');
    wait(s, TUNING.grillTime + 0.2);
    expect(tapGrill(s, 0)[0]).toMatchObject({ type: 'served', crispy: true });
    expect(s.grill[0]).toBeNull();
  });

  it('geç kalınırsa yanar ve çöpe gider', () => {
    const s = grillOrder();
    serve(s);
    wait(s, TUNING.grillTime + TUNING.grillWindow + 0.2);
    expect(grillState(s.grill[0]!)).toBe('burnt');
    expect(tapGrill(s, 0)[0].type).toBe('wasted');
    expect(s.served).toBe(0);
  });
});

describe('ikram ve özel gün', () => {
  it('çay sabrı doldurur, çırak servis yapar', () => {
    const s = createShift(1, 3);
    expect(useBooster(s, 'cay')).toEqual([]);
    waitForCustomer(s);
    wait(s, 5);
    useBooster(s, 'cay');
    for (const c of s.slots) if (c) expect(c.patience).toBe(c.maxPatience);
    useBooster(s, 'cirak');
    expect(s.served).toBe(1);
  });

  it('teftiş gününde yanlış sipariş can götürür', () => {
    expect(dayEvent(5)).toBe('mac');
    expect(dayEvent(7)).toBe('teftis');
    const s = createShift(7, 1);
    for (let i = 0; i < 3; i++) addItem(s, 'et');
    serve(s);
    expect(s.hearts).toBe(s.maxHearts - 1);
  });
});

describe('ekip ve ekipman', () => {
  const ALL = perksFor({ cirak: 3, cayci: 2, izgaraci: 1, ocak: 2, doner: 1 });

  it('seviye yoksa hiçbir şey değişmez', () => {
    expect(perksFor({})).toEqual(NO_PERKS);
  });

  it('çırak tek başına servis yapar', () => {
    const s = createShift(8, 4, perksFor({ cirak: 1 }));
    wait(s, 14);
    expect(s.served).toBeGreaterThan(0);
  });

  it('döner makinesi dürümü etle başlatır ve çöp bunu korur', () => {
    const s = createShift(8, 4, ALL);
    expect(s.build).toEqual({ et: 1 });
    addItem(s, 'domates');
    trash(s);
    expect(s.build).toEqual({ et: 1 });
    expect(trash(s)).toEqual([]);
  });

  it('ekip yavaş oyuncuyu belirgin biçimde rahatlatır', () => {
    let alone = 0;
    let crewed = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const a = createShift(15, seed);
      play(a, 1.4);
      const b = createShift(15, seed, ALL);
      play(b, 1.4);
      alone += Number(a.won);
      crewed += Number(b.won);
    }
    expect(crewed).toBeGreaterThan(alone + 8);
  });

  it('tam ekiple bile gece mesaisi biter', () => {
    const s = createShift(1, 7, ALL, true);
    play(s, 0.7, 3000);
    expect(s.over).toBe(true);
  });
});

describe('ekmek arası ve hedefler', () => {
  it('ekmek aç/kapa çalışır, 7. günden önce yoktur', () => {
    expect(addItem(createShift(6, 1), 'ekmek')).toEqual([]);
    const s = createShift(7, 1);
    addItem(s, 'ekmek');
    expect(s.build.ekmek).toBe(1);
    addItem(s, 'ekmek');
    expect(s.build.ekmek).toBeUndefined();
  });

  it('7. günün ilk müşterisi ekmek arası ister', () => {
    const s = createShift(7, 5);
    waitForCustomer(s);
    expect(s.slots.find(Boolean)!.order.ekmek).toBe(1);
  });

  it('hatasız gün üç yıldız getirir', () => {
    const s = createShift(4, 2);
    play(s, 0.4);
    expect(goalsFor(4)).toHaveLength(3);
    expect(metGoals(s)).toEqual([true, true, true]);
    expect(Object.values(s.faces).reduce((a, b) => a + b, 0)).toBe(s.served);
  });
});

describe('yıldız hedefi ulaşılabilirliği', () => {
  it('orta hızda oyuncu her günün üçüncü hedefini en az %40 tutturur', () => {
    for (let day = 1; day <= 30; day++) {
      let met = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const s = createShift(day, seed * 977);
        play(s, 0.8);
        met += Number(metGoals(s)[2]);
      }
      expect.soft(met / 30, `gün ${day}`).toBeGreaterThanOrEqual(0.4);
    }
  });
});
