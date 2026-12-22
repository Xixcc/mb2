import type { Mission, SaveData } from './save';
import { CATS } from './skins';

export interface RunSummary {
  score: number;
  perfects: number;
  collected: number;
  fevers: number;
  daily: boolean;
  day: string;
}

export function dayKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Koşu sonu kazancı: toplanan parçalar + skor primi. */
export function runReward(run: RunSummary): number {
  return run.collected * 3 + Math.floor(run.score / 5);
}

const MISSION_BASE: Record<Mission['kind'], { target: number; reward: number }> = {
  score: { target: 20, reward: 40 },
  perfect: { target: 10, reward: 30 },
  shard: { target: 15, reward: 30 },
  fever: { target: 2, reward: 40 },
  runs: { target: 5, reward: 20 },
};
const KINDS = Object.keys(MISSION_BASE) as Mission['kind'][];

export function makeMission(tier: number): Mission {
  const kind = KINDS[tier % KINDS.length];
  const scale = 1 + Math.floor(tier / KINDS.length) * 0.5;
  return {
    kind,
    target: Math.round(MISSION_BASE[kind].target * scale),
    reward: Math.round(MISSION_BASE[kind].reward * scale),
    progress: 0,
  };
}

export function fillMissions(save: SaveData): void {
  while (save.missions.length < 3) save.missions.push(makeMission(save.missionTier++));
}

export function applyRun(save: SaveData, run: RunSummary): { newBest: boolean; reward: number } {
  save.runs++;
  const newBest = run.score > save.best;
  if (newBest) save.best = run.score;
  if (run.daily) {
    if (save.dailyDay !== run.day) {
      save.dailyDay = run.day;
      save.dailyBest = 0;
    }
    save.dailyBest = Math.max(save.dailyBest, run.score);
  }
  const reward = runReward(run);
  save.shards += reward;

  for (const m of save.missions) {
    const gain = { score: 0, perfect: run.perfects, shard: run.collected, fever: run.fevers, runs: 1 }[m.kind];
    m.progress = Math.min(m.target, m.kind === 'score' ? Math.max(m.progress, run.score) : m.progress + gain);
  }
  return { newBest, reward };
}

export function claimMission(save: SaveData, index: number): boolean {
  const m = save.missions[index];
  if (!m || m.progress < m.target) return false;
  save.shards += m.reward;
  save.missions[index] = makeMission(save.missionTier++);
  return true;
}

export const GIFT_REWARDS = [20, 30, 40, 60, 80, 100, 200] as const;

export function giftState(save: SaveData, today: Date = new Date()): { available: boolean; day: number } {
  if (save.lastGiftDay === dayKey(today)) {
    return { available: false, day: (save.giftStreak - 1) % GIFT_REWARDS.length };
  }
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const streak = save.lastGiftDay === dayKey(yesterday) ? save.giftStreak : 0;
  return { available: true, day: streak % GIFT_REWARDS.length };
}

export function claimGift(save: SaveData, today: Date = new Date()): number {
  const state = giftState(save, today);
  if (!state.available) return 0;
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  save.giftStreak = save.lastGiftDay === dayKey(yesterday) ? save.giftStreak + 1 : 1;
  save.lastGiftDay = dayKey(today);
  const amount = GIFT_REWARDS[state.day];
  save.shards += amount;
  return amount;
}

/** Sıradaki alınabilir kedi için kaç balık eksik? Hepsi alındıysa null. */
export function fishToNextCat(save: SaveData): number | null {
  const next = CATS.filter((c) => !c.premium && !save.owned.includes(c.id)).sort((a, b) => a.price - b.price)[0];
  return next ? Math.max(0, next.price - save.shards) : null;
}

export function buyOrSelectCat(save: SaveData, id: string): boolean {
  const skin = CATS.find((c) => c.id === id);
  if (!skin) return false;
  if (!save.owned.includes(id)) {
    if (skin.premium || save.shards < skin.price) return false;
    save.shards -= skin.price;
    save.owned.push(id);
  }
  save.skin = id;
  return true;
}
