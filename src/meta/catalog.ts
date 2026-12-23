import type { Booster, Perks } from '../core/shift';
import type { TextKey } from './i18n';

export interface Upgrade {
  id: 'cirak' | 'cayci' | 'izgaraci' | 'ocak' | 'doner' | 'stool' | 'sign' | 'heart' | 'knife';
  group: 'crew' | 'kitchen' | 'shop';
  name: TextKey;
  desc: TextKey;
  /** Her seviyenin satışa çıktığı gün. */
  days: readonly number[];
  /** Her seviyenin fiyatı. */
  prices: readonly number[];
}

export const UPGRADES: readonly Upgrade[] = [
  { id: 'cirak', group: 'crew', name: 'uCirak', desc: 'uCirakD', days: [3, 13, 26], prices: [250, 1500, 5000] },
  { id: 'cayci', group: 'crew', name: 'uCayci', desc: 'uCayciD', days: [8, 22], prices: [900, 3500] },
  { id: 'izgaraci', group: 'crew', name: 'uIzgaraci', desc: 'uIzgaraciD', days: [17], prices: [2500] },
  { id: 'ocak', group: 'kitchen', name: 'uOcak', desc: 'uOcakD', days: [6, 19], prices: [500, 2500] },
  { id: 'doner', group: 'kitchen', name: 'uDoner', desc: 'uDonerD', days: [28], prices: [5000] },
  { id: 'stool', group: 'shop', name: 'uStool', desc: 'uStoolD', days: [1, 11, 24], prices: [120, 900, 3500] },
  { id: 'sign', group: 'shop', name: 'uSign', desc: 'uSignD', days: [2, 15, 33], prices: [150, 1500, 6000] },
  { id: 'heart', group: 'shop', name: 'uHeart', desc: 'uHeartD', days: [10], prices: [1200] },
  { id: 'knife', group: 'shop', name: 'uKnife', desc: 'uKnifeD', days: [9, 31], prices: [800, 4500] },
];

export interface Unlock {
  name: TextKey;
  day: number;
  /** 1'den başlar; mekânda 1. */
  level: number;
  upgrade?: Upgrade;
}

/** Gün sırasına göre bütün açılımlar (1. günde zaten açık olanlar hariç). */
export function unlocks(): Unlock[] {
  return [
    ...UPGRADES.flatMap((u) => u.days.map((day, i) => ({ name: u.name, day, level: i + 1, upgrade: u }))),
    ...VENUES.map((v) => ({ name: v.name, day: v.day, level: 1 })),
  ]
    .filter((x) => x.day > 1)
    .sort((a, b) => a.day - b.day);
}

/** Dükkânın büyüme aşamaları; sırayla taşınılır. */
export interface Venue {
  name: TextKey;
  /** "... taşındın" kutlaması. */
  moved: TextKey;
  day: number;
  price: number;
  tip: number;
  patience: number;
}

export const VENUES: readonly Venue[] = [
  { name: 'vCart', moved: 'vCart', day: 1, price: 0, tip: 0, patience: 0 },
  { name: 'vKiosk', moved: 'movedKiosk', day: 5, price: 600, tip: 0.2, patience: 0.05 },
  { name: 'vShop', moved: 'movedShop', day: 14, price: 4000, tip: 0.45, patience: 0.1 },
  { name: 'vRestaurant', moved: 'movedRestaurant', day: 30, price: 12000, tip: 0.8, patience: 0.15 },
];

export const venueAt = (level: number): Venue => VENUES[Math.max(0, Math.min(level, VENUES.length - 1))];
export const nextVenue = (level: number): Venue | undefined => VENUES[level + 1];

export function perksFor(levels: Record<string, number>, venue = 0): Perks {
  const level = (id: Upgrade['id']) => levels[id] ?? 0;
  const pick = (values: number[], id: Upgrade['id']) => values[Math.min(level(id), values.length - 1)];
  return {
    patienceBonus: level('stool') * 0.1 + venueAt(venue).patience,
    tipBonus: level('sign') * 0.15 + venueAt(venue).tip,
    extraHearts: level('heart'),
    feverComboCut: level('knife'),
    helperWork: pick([0, 10, 7.5, 5], 'cirak'),
    helperRest: pick([0, 12, 7, 3], 'cirak'),
    teaEvery: pick([0, 14, 9], 'cayci'),
    grillMaster: level('izgaraci') > 0,
    cookFactor: pick([1, 0.65, 0.4], 'ocak'),
    meatReady: level('doner') > 0,
  };
}

export const affordable = (u: Upgrade, levels: Record<string, number>, day: number, coins: number): boolean =>
  day >= (u.days[levels[u.id] ?? 0] ?? Infinity) && (u.prices[levels[u.id] ?? 0] ?? Infinity) <= coins;

export interface Awning {
  id: string;
  a: string;
  b: string;
  price: number;
  premium?: boolean;
}

export const AWNINGS: readonly Awning[] = [
  { id: 'kirmizi', a: '#e8483f', b: '#fff3dc', price: 0 },
  { id: 'mavi', a: '#2f8fd8', b: '#fff3dc', price: 200 },
  { id: 'yesil', a: '#3fae5a', b: '#fff3dc', price: 350 },
  { id: 'mor', a: '#8e5bd0', b: '#ffd1ec', price: 600 },
  { id: 'gece', a: '#22223a', b: '#59e0d0', price: 1200 },
  { id: 'altin', a: '#f2a900', b: '#ffe58a', price: 0, premium: true },
];

export const awningById = (id: string): Awning => AWNINGS.find((x) => x.id === id) ?? AWNINGS[0];

export const BOOSTERS: readonly { id: Booster; name: TextKey; desc: TextKey; price: number }[] = [
  { id: 'cay', name: 'bCay', desc: 'bCayD', price: 60 },
  { id: 'cirak', name: 'bCirak', desc: 'bCirakD', price: 120 },
];
