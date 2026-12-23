/** Günün üç hedefi (yıldızlar), müdavimler ve başarımlar. */
import { FACES, type Face, type Shift } from '../core/shift';
import type { TextKey } from './i18n';
import type { SaveData } from './save';

export type GoalId = 'finish' | 'noLoss' | 'fast' | 'clean' | 'crispy';
export interface Goal {
  id: GoalId;
  target: number;
}

const FAST_GOAL = 4;

export function goalsFor(day: number): Goal[] {
  const third = (['fast', 'clean', 'crispy'] as const)[day === 1 ? 0 : day % 3];
  // Jet servis sayısı müşteri sayısıyla değil oyuncunun hızıyla artar; eşik bu yüzden sabit.
  const target = third === 'fast' ? FAST_GOAL : third === 'crispy' ? 2 : 0;
  return [{ id: 'finish', target: 0 }, { id: 'noLoss', target: 0 }, { id: third, target }];
}

/** Hedeflerin tutup tutmadığı; gün bitirilemediyse hiçbiri sayılmaz. */
export function metGoals(shift: Shift): boolean[] {
  return goalsFor(shift.day).map(({ id, target }) => {
    if (!shift.won) return false;
    if (id === 'noLoss') return shift.lost === 0;
    if (id === 'fast') return shift.fastServes >= target;
    if (id === 'clean') return shift.wrong === 0;
    if (id === 'crispy') return shift.crispy >= target;
    return true;
  });
}

export const totalStars = (save: SaveData): number => Object.values(save.stars).reduce((a, b) => a + b, 0);

export const CHEST_STARS = 9;
export const chestReward = (index: number): number => 150 + index * 50;
export const chestReady = (save: SaveData): boolean => totalStars(save) >= (save.chests + 1) * CHEST_STARS;

export function claimChest(save: SaveData): number {
  if (!chestReady(save)) return 0;
  const reward = chestReward(save.chests++);
  save.coins += reward;
  return reward;
}

export const REGULARS: readonly Face[] = [...FACES, 'kedi'];
/** Dostluk seviyesi için gereken toplam servis ve ödülü. */
export const FRIEND_LEVELS = [
  { serves: 8, reward: 60 },
  { serves: 30, reward: 150 },
  { serves: 80, reward: 400 },
] as const;

export const friendLevel = (serves: number): number => FRIEND_LEVELS.filter((l) => serves >= l.serves).length;

export interface FriendUp {
  face: Face;
  level: number;
  reward: number;
}

export function addFriends(save: SaveData, served: Partial<Record<Face, number>>): FriendUp[] {
  const ups: FriendUp[] = [];
  for (const [face, n] of Object.entries(served) as [Face, number][]) {
    const before = save.friends[face] ?? 0;
    save.friends = { ...save.friends, [face]: before + n };
    for (let level = friendLevel(before) + 1; level <= friendLevel(before + n); level++) {
      const reward = FRIEND_LEVELS[level - 1].reward;
      save.coins += reward;
      ups.push({ face, level, reward });
    }
  }
  return ups;
}

export interface Achievement {
  id: string;
  name: TextKey;
  tiers: readonly number[];
  value: (save: SaveData) => number;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'served', name: 'aServed', tiers: [50, 250, 1000, 5000], value: (s) => s.stats.served ?? 0 },
  { id: 'fast', name: 'aFast', tiers: [30, 150, 600], value: (s) => s.stats.fast ?? 0 },
  { id: 'crispy', name: 'aCrispy', tiers: [10, 75, 300], value: (s) => s.stats.crispy ?? 0 },
  { id: 'fever', name: 'aFever', tiers: [5, 30, 120], value: (s) => s.stats.fever ?? 0 },
  { id: 'stars', name: 'aStars', tiers: [15, 45, 90], value: totalStars },
  { id: 'crew', name: 'aCrew', tiers: [1, 3, 6], value: (s) => ['cirak', 'cayci', 'izgaraci'].reduce((a, id) => a + (s.upgrades[id] ?? 0), 0) },
  { id: 'venue', name: 'aVenue', tiers: [1, 2, 3], value: (s) => s.venue },
];

/** Sıradaki alınmamış basamak; hepsi alındıysa undefined. */
export function achievementState(save: SaveData, a: Achievement): { target: number | undefined; value: number; reward: number; tier: number } {
  const tier = save.achieved[a.id] ?? 0;
  return { tier, target: a.tiers[tier], value: a.value(save), reward: 50 * (tier + 1) * (tier + 1) };
}

export function claimAchievement(save: SaveData, id: string): boolean {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return false;
  const state = achievementState(save, a);
  if (state.target === undefined || state.value < state.target) return false;
  save.coins += state.reward;
  save.achieved = { ...save.achieved, [id]: state.tier + 1 };
  return true;
}
