import type { Mission, SaveData } from './save';
import { AWNINGS, BOOSTERS, UPGRADES, nextVenue } from './catalog';

export interface ShiftSummary {
  earned: number;
  served: number;
  fastServes: number;
  fevers: number;
  won: boolean;
  endless: boolean;
  day: number;
  crispy: number;
  today: string;
}

export function dayKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const MISSION_BASE: Record<Mission['kind'], { target: number; reward: number }> = {
  serve: { target: 15, reward: 40 },
  fast: { target: 8, reward: 40 },
  fever: { target: 2, reward: 50 },
  day: { target: 2, reward: 60 },
  coin: { target: 250, reward: 50 },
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

export function applyShift(save: SaveData, shift: ShiftSummary): { newBest: boolean } {
  save.shifts++;
  save.coins += shift.earned;
  let newBest = false;
  if (shift.endless) {
    newBest = shift.earned > save.nightBest;
    if (newBest) save.nightBest = shift.earned;
    if (save.nightDay !== shift.today) {
      save.nightDay = shift.today;
      save.nightToday = 0;
    }
    save.nightToday = Math.max(save.nightToday, shift.earned);
  } else if (shift.won && shift.day >= save.day) save.day++;

  const stats = { ...save.stats };
  for (const [key, gain] of Object.entries({ served: shift.served, fast: shift.fastServes, fever: shift.fevers, crispy: shift.crispy })) {
    stats[key] = (stats[key] ?? 0) + gain;
  }
  save.stats = stats;

  for (const m of save.missions) {
    const gain = {
      serve: shift.served,
      fast: shift.fastServes,
      fever: shift.fevers,
      day: shift.won && !shift.endless ? 1 : 0,
      coin: shift.earned,
    }[m.kind];
    m.progress = Math.min(m.target, m.progress + gain);
  }
  return { newBest };
}

export function claimMission(save: SaveData, index: number): boolean {
  const m = save.missions[index];
  if (!m || m.progress < m.target) return false;
  save.coins += m.reward;
  save.missions[index] = makeMission(save.missionTier++);
  return true;
}

export function buyUpgrade(save: SaveData, id: string): boolean {
  const upgrade = UPGRADES.find((u) => u.id === id);
  const level = save.upgrades[id] ?? 0;
  const price = upgrade?.prices[level];
  if (!upgrade || price === undefined || save.coins < price || save.day < upgrade.days[level]) return false;
  save.coins -= price;
  save.upgrades = { ...save.upgrades, [id]: level + 1 };
  return true;
}

export function moveVenue(save: SaveData): boolean {
  const next = nextVenue(save.venue);
  if (!next || save.day < next.day || save.coins < next.price) return false;
  save.coins -= next.price;
  save.venue++;
  return true;
}

export function buyBooster(save: SaveData, id: string): boolean {
  const booster = BOOSTERS.find((b) => b.id === id);
  if (!booster || save.coins < booster.price) return false;
  save.coins -= booster.price;
  addBooster(save, booster.id, 1);
  return true;
}

export function addBooster(save: SaveData, id: string, amount: number): void {
  save.boosters = { ...save.boosters, [id]: (save.boosters[id] ?? 0) + amount };
}

export function buyOrSelectAwning(save: SaveData, id: string): boolean {
  const awning = AWNINGS.find((a) => a.id === id);
  if (!awning) return false;
  if (!save.owned.includes(id)) {
    if (awning.premium || save.coins < awning.price) return false;
    save.coins -= awning.price;
    save.owned.push(id);
  }
  save.awning = id;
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
  save.coins += amount;
  return amount;
}
