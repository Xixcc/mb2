import { step, tap } from './world';
import type { World } from './types';

function clone(w: World): World {
  return {
    ...w,
    spark: { ...w.spark },
    velocity: { ...w.velocity },
    nodes: w.nodes.map((n) => ({ ...n })),
    shards: w.shards.map((s) => ({ ...s })),
    mines: w.mines,
  };
}

/**
 * "Şu an dokunsam yakalar mıyım?" sorusunu dünyanın kopyasında dener.
 * Denge testleri ve tanıtım videosu kaydı (?autoplay) için.
 */
export function shouldTap(world: World, perfectOnly = false): boolean {
  if (world.phase !== 'orbit') return false;
  const sim = clone(world);
  tap(sim);
  while (sim.phase === 'flight') {
    for (const e of step(sim)) {
      if (e.type === 'capture') return !perfectOnly || e.perfect;
      if (e.type === 'death') return false;
    }
  }
  return false;
}
