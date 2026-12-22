import { CONFIG } from './config';
import { nextRandom, randomRange } from './rng';
import type { CoreNode, NodeKind, World } from './types';

export function difficulty(score: number): number {
  return Math.min(1, score / CONFIG.difficultyFullScore);
}

/** Bir sonraki çekirdeği (ve aradaki parça / mayınları) üretir. */
export function spawnNode(world: World): void {
  const prev = world.nodes[world.nodes.length - 1];
  const index = world.nextIndex++;
  const d = Math.min(1, index / 80);

  const y = prev.y + randomRange(world, 150 + 20 * d, 185 + 45 * d);
  let x = randomRange(world, 70, CONFIG.width - 70);
  // Üst üste gelen çekirdekler sıkıcı: yatayda en az 50 birim ayır.
  if (Math.abs(x - prev.baseX) < 50) {
    x = prev.baseX < CONFIG.width / 2 ? prev.baseX + 80 : prev.baseX - 80;
  }

  let kind: NodeKind = 'normal';
  const roll = nextRandom(world);
  if (index >= CONFIG.fragileFromIndex && roll < 0.18) kind = 'fragile';
  else if (index >= CONFIG.movingFromIndex && roll < 0.45) kind = 'moving';

  const node: CoreNode = {
    index,
    kind,
    x,
    y,
    baseX: x,
    amplitude: 0,
    phase: randomRange(world, 0, Math.PI * 2),
    broken: false,
  };
  if (kind === 'moving') {
    node.amplitude = Math.min(randomRange(world, 30, 70), x - 45, CONFIG.width - 45 - x);
  }
  world.nodes.push(node);

  if (index >= 2 && nextRandom(world) < 0.55) {
    const t = randomRange(world, 0.35, 0.65);
    world.shards.push({
      id: world.nextId++,
      x: prev.baseX + (x - prev.baseX) * t,
      y: prev.y + (y - prev.y) * t,
      taken: false,
    });
  }

  if (index >= CONFIG.minesFromIndex && nextRandom(world) < 0.3) {
    // Mayın, doğrudan yolun yanında durur: zamanlamayı zorlaştırır ama yolu kapatmaz.
    const side = (prev.baseX + x) / 2 < CONFIG.width / 2 ? 1 : -1;
    const mx = (prev.baseX + x) / 2 + side * randomRange(world, 100, 140);
    world.mines.push({
      id: world.nextId++,
      x: Math.max(24, Math.min(CONFIG.width - 24, mx)),
      y: (prev.y + y) / 2,
    });
  }
}

export function ensureNodes(world: World): void {
  while (world.nextIndex <= world.current + 8) spawnNode(world);
}

/** Ekranın çok altında kalan nesneleri at. */
export function prune(world: World): void {
  const limit = world.voidY - 300;
  world.nodes = world.nodes.filter((n) => n.index >= world.current || n.y > limit);
  world.shards = world.shards.filter((s) => !s.taken && s.y > limit);
  world.mines = world.mines.filter((m) => m.y > limit);
}
