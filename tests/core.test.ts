import { describe, expect, it } from 'vitest';
import { shouldTap } from '../src/core/bot';
import { CONFIG } from '../src/core/config';
import { seedFromString } from '../src/core/rng';
import { createWorld, revive, step, tap } from '../src/core/world';
import type { World } from '../src/core/types';

/** Bot önce tam isabet bekler; bulamazsa herhangi bir yakalamayı kabul eder. */
function playBot(world: World, targetScore: number, maxSeconds = 900): void {
  let waited = 0;
  while (world.phase !== 'dead' && world.score < targetScore && world.time < maxSeconds) {
    if (world.phase === 'orbit') {
      waited += CONFIG.step;
      if (shouldTap(world, waited < 1)) {
        tap(world);
        waited = 0;
      }
    }
    step(world);
  }
}

function idle(world: World, seconds: number): void {
  for (let t = 0; t < seconds; t += CONFIG.step) step(world);
}

describe('dünya', () => {
  it('aynı tohum aynı bölümü üretir', () => {
    expect(createWorld(7).nodes).toEqual(createWorld(7).nodes);
    expect(createWorld(seedFromString('2026-12-22')).nodes).toEqual(
      createWorld(seedFromString('2026-12-22')).nodes,
    );
  });

  it('ilk dokunuştan önce boşluk yükselmez', () => {
    const w = createWorld(1);
    idle(w, 60);
    expect(w.phase).toBe('orbit');
  });

  it('dokununca fırlar, yalnızca yörüngedeyken', () => {
    const w = createWorld(1);
    expect(tap(w)).toHaveLength(1);
    expect(w.phase).toBe('flight');
    expect(tap(w)).toHaveLength(0);
  });

  it('ilk yakalamadan önce ıskalamak öldürmez', () => {
    const w = createWorld(1);
    tap(w); // açı 0: dümdüz yukarı
    w.nodes = w.nodes.filter((n) => n.index === 0);
    idle(w, 3);
    expect(w.phase).toBe('orbit');
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('bölüm oynanabilir (tohum %i)', (seed) => {
    const w = createWorld(seed);
    playBot(w, 250);
    expect(w.deathCause).toBeNull();
    expect(w.score).toBeGreaterThanOrEqual(250);
  });

  it('art arda tam isabet fever başlatır', () => {
    const w = createWorld(3);
    playBot(w, 80);
    expect(w.perfects).toBeGreaterThan(0);
    expect(w.fevers).toBeGreaterThan(0);
  });

  it('oyuncu beklerse boşluk yakalar; bir kez canlanılır', () => {
    const w = createWorld(2);
    playBot(w, 5);
    idle(w, 60);
    expect(w.phase).toBe('dead');
    expect(revive(w)).toBe(true);
    expect(w.phase).toBe('orbit');
    idle(w, 60);
    expect(w.phase).toBe('dead');
    expect(revive(w)).toBe(false);
  });
});
