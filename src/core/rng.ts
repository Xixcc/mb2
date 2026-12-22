/** mulberry32: küçük, hızlı, tohumlu RNG. Durum tek bir sayı olduğu için dünya ile birlikte kopyalanabilir. */
export function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomRange(state: { seed: number }, min: number, max: number): number {
  return min + nextRandom(state) * (max - min);
}

/** Aynı metinden her zaman aynı tohum (günlük meydan okuma için). */
export function seedFromString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
}
