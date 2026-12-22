import { CONFIG } from './config';
import { difficulty, ensureNodes, prune } from './levelgen';
import type { CoreNode, DeathCause, GameEvent, World } from './types';

export function createWorld(seed: number): World {
  const first: CoreNode = {
    index: 0,
    kind: 'normal',
    x: CONFIG.width / 2,
    y: 0,
    baseX: CONFIG.width / 2,
    amplitude: 0,
    phase: 0,
    broken: false,
  };
  const world: World = {
    seed,
    time: 0,
    phase: 'orbit',
    nodes: [first],
    shards: [],
    mines: [],
    nextIndex: 1,
    nextId: 1,
    spark: { x: first.x + CONFIG.orbitRadius, y: 0 },
    velocity: { x: 0, y: 0 },
    current: 0,
    angle: 0,
    spin: 1,
    radius: CONFIG.orbitRadius,
    orbitTime: 0,
    flightTime: 0,
    voidY: -CONFIG.voidStartLag,
    score: 0,
    captures: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    feverLeft: 0,
    fevers: 0,
    collected: 0,
    deathCause: null,
    revived: false,
  };
  ensureNodes(world);
  return world;
}

export function currentNode(world: World): CoreNode {
  return world.nodes.find((n) => n.index === world.current)!;
}

export function captureRadius(world: World): number {
  const d = difficulty(world.score);
  const base = CONFIG.captureRadiusStart + (CONFIG.captureRadiusMin - CONFIG.captureRadiusStart) * d;
  return world.feverLeft > 0 ? base + CONFIG.feverCaptureBonus : base;
}

export function orbitSpeed(world: World): number {
  return CONFIG.orbitSpeedStart + (CONFIG.orbitSpeedMax - CONFIG.orbitSpeedStart) * difficulty(world.score);
}

export function voidSpeed(world: World): number {
  if (world.captures < CONFIG.voidGraceCaptures) return 0;
  const speed = CONFIG.voidStartSpeed + (CONFIG.voidMaxSpeed - CONFIG.voidStartSpeed) * difficulty(world.score);
  return world.feverLeft > 0 ? speed * CONFIG.feverVoidFactor : speed;
}

/** Oyuncunun tek girdisi: yörüngeden teğet yönde fırla. */
export function tap(world: World): GameEvent[] {
  if (world.phase !== 'orbit') return [];
  const speed = CONFIG.flightSpeed;
  world.velocity = {
    x: -Math.sin(world.angle) * world.spin * speed,
    y: Math.cos(world.angle) * world.spin * speed,
  };
  world.phase = 'flight';
  world.flightTime = 0;
  return [{ type: 'release' }];
}

/** Kıvılcımı mevcut çekirdeğin yörüngesine geri koyar. */
function resetToOrbit(world: World): void {
  const node = currentNode(world);
  world.phase = 'orbit';
  world.angle = 0;
  world.radius = CONFIG.orbitRadius;
  world.orbitTime = 0;
  world.flightTime = 0;
  world.velocity = { x: 0, y: 0 };
  world.spark = { x: node.x + CONFIG.orbitRadius, y: node.y };
}

function die(world: World, cause: DeathCause, events: GameEvent[]): void {
  // Öğrenme anı: ilk yakalamaya kadar ıskalamak cezasız.
  if (world.captures === 0) {
    resetToOrbit(world);
    return;
  }
  world.phase = 'dead';
  world.deathCause = cause;
  world.combo = 0;
  world.feverLeft = 0;
  events.push({ type: 'death', cause, x: world.spark.x, y: world.spark.y });
}

function capture(world: World, node: CoreNode, events: GameEvent[]): void {
  const speed = Math.hypot(world.velocity.x, world.velocity.y);
  const rx = world.spark.x - node.x;
  const ry = world.spark.y - node.y;
  const cross = rx * world.velocity.y - ry * world.velocity.x;
  // Uçuş çizgisinin merkeze en yakın mesafesi: ne kadar "tam isabet".
  const miss = Math.abs(cross) / speed;
  const perfect = miss <= CONFIG.perfectDistance;
  const skipped = node.index - world.current - 1;

  world.combo = perfect ? world.combo + 1 : 0;
  world.maxCombo = Math.max(world.maxCombo, world.combo);
  if (perfect) world.perfects++;
  world.captures++;

  let points = 1 + skipped * 2 + (perfect ? Math.min(world.combo, 4) : 0);
  if (world.feverLeft > 0) points *= 2;
  world.score += points;

  world.current = node.index;
  world.phase = 'orbit';
  world.angle = Math.atan2(ry, rx);
  world.spin = cross >= 0 ? 1 : -1;
  world.radius = Math.max(16, Math.hypot(rx, ry));
  world.orbitTime = 0;

  events.push({ type: 'capture', node: node.index, points, perfect, combo: world.combo, x: node.x, y: node.y });

  if (world.combo >= CONFIG.feverCombo && world.feverLeft <= 0) {
    world.feverLeft = CONFIG.feverDuration;
    world.fevers++;
    events.push({ type: 'fever' });
  }
  ensureNodes(world);
  prune(world);
}

/** Dünyayı sabit bir adım ilerletir. */
export function step(world: World, dt: number = CONFIG.step): GameEvent[] {
  const events: GameEvent[] = [];
  if (world.phase === 'dead') return events;

  world.time += dt;
  if (world.feverLeft > 0) world.feverLeft = Math.max(0, world.feverLeft - dt);

  for (const n of world.nodes) {
    if (n.kind === 'moving') n.x = n.baseX + Math.sin(world.time * 1.4 + n.phase) * n.amplitude;
  }

  if (world.phase === 'orbit') {
    const node = currentNode(world);
    world.orbitTime += dt;
    world.angle += world.spin * orbitSpeed(world) * dt;
    world.radius += (CONFIG.orbitRadius - world.radius) * Math.min(1, dt * 10);
    world.spark.x = node.x + Math.cos(world.angle) * world.radius;
    world.spark.y = node.y + Math.sin(world.angle) * world.radius;
    if (node.kind === 'fragile' && world.orbitTime >= CONFIG.fragileTime) {
      node.broken = true;
      events.push({ type: 'break', x: node.x, y: node.y });
      events.push(...tap(world));
    }
  } else {
    world.flightTime += dt;
    world.spark.x += world.velocity.x * dt;
    world.spark.y += world.velocity.y * dt;

    const left = CONFIG.wallMargin;
    const right = CONFIG.width - CONFIG.wallMargin;
    if (world.spark.x < left || world.spark.x > right) {
      world.spark.x = world.spark.x < left ? 2 * left - world.spark.x : 2 * right - world.spark.x;
      world.velocity.x = -world.velocity.x;
      events.push({ type: 'bounce', x: world.spark.x, y: world.spark.y });
    }

    const radius = captureRadius(world);
    for (const n of world.nodes) {
      if (n.broken || n.index <= world.current) continue;
      if (Math.hypot(world.spark.x - n.x, world.spark.y - n.y) <= radius) {
        capture(world, n, events);
        break;
      }
    }
    if (world.phase === 'flight' && world.flightTime > CONFIG.maxFlightTime) die(world, 'lost', events);
  }

  for (const s of world.shards) {
    if (!s.taken && Math.hypot(world.spark.x - s.x, world.spark.y - s.y) <= CONFIG.sparkRadius + 16) {
      s.taken = true;
      world.collected++;
      events.push({ type: 'shard', x: s.x, y: s.y });
    }
  }

  // phase yukarıda değişmiş olabilir
  if ((world.phase as World['phase']) !== 'dead' && world.feverLeft <= 0) {
    for (const m of world.mines) {
      if (Math.hypot(world.spark.x - m.x, world.spark.y - m.y) <= CONFIG.sparkRadius + CONFIG.mineRadius) {
        die(world, 'mine', events);
        break;
      }
    }
  }

  const focusY = currentNode(world).y;
  world.voidY = Math.max(world.voidY + voidSpeed(world) * dt, focusY - CONFIG.voidMaxLag);
  if ((world.phase as World['phase']) !== 'dead' && world.spark.y < world.voidY) die(world, 'void', events);

  return events;
}

/** Ödüllü reklam sonrası: son çekirdeğe geri dön. Koşu başına bir kez. */
export function revive(world: World): boolean {
  if (world.phase !== 'dead' || world.revived) return false;
  const node = currentNode(world);
  if (node.broken) {
    node.broken = false;
    node.kind = 'normal';
  }
  world.revived = true;
  world.deathCause = null;
  resetToOrbit(world);
  world.voidY = node.y - CONFIG.voidStartLag;
  world.mines = world.mines.filter((m) => Math.abs(m.y - node.y) > 260);
  return true;
}
