import { describe, expect, it } from 'vitest';
import { botMove } from '../src/core/bot';
import { TUNING, dayPlan } from '../src/core/config';
import { NO_PERKS, addItem, createShift, itemCount, revive, serve, stars, step, type Shift } from '../src/core/shift';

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
  it.each([1, 2, 3, 5, 8, 12, 20])('gün %i insan hızında geçilebilir', (day) => {
    for (const seed of [1, 2, 3, 4]) {
      const s = createShift(day, seed);
      play(s, 0.5);
      expect(s.won).toBe(true);
      expect(s.served).toBeGreaterThanOrEqual(dayPlan(day).customers - 2);
    }
  });

  it('çok yavaş oyuncu kaybeder; bir kez ikinci şans', () => {
    const s = createShift(8, 1);
    play(s, 6);
    expect(s.won).toBe(false);
    expect(stars(s)).toBe(0);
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
    expect(s.over).toBe(true);
    expect(s.day).toBeGreaterThan(3);
    expect(s.hearts).toBe(0);
    expect(TUNING.hearts).toBe(3);
  });
});
