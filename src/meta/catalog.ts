import type { Booster, Perks } from '../core/shift';
import type { TextKey } from './i18n';

export interface Upgrade {
  id: 'cirak' | 'cayci' | 'izgaraci' | 'ocak' | 'doner' | 'stool' | 'sign' | 'heart' | 'knife';
  group: 'crew' | 'kitchen' | 'shop';
  name: TextKey;
  desc: TextKey;
  /** Kaçıncı günde satışa çıkar. */
  day: number;
  /** Her seviyenin fiyatı. */
  prices: readonly number[];
}

export const UPGRADES: readonly Upgrade[] = [
  { id: 'cirak', group: 'crew', name: 'uCirak', desc: 'uCirakD', day: 3, prices: [250, 700, 1500] },
  { id: 'cayci', group: 'crew', name: 'uCayci', desc: 'uCayciD', day: 5, prices: [450, 1100] },
  { id: 'izgaraci', group: 'crew', name: 'uIzgaraci', desc: 'uIzgaraciD', day: 6, prices: [700] },
  { id: 'ocak', group: 'kitchen', name: 'uOcak', desc: 'uOcakD', day: 4, prices: [300, 800] },
  { id: 'doner', group: 'kitchen', name: 'uDoner', desc: 'uDonerD', day: 7, prices: [900] },
  { id: 'stool', group: 'shop', name: 'uStool', desc: 'uStoolD', day: 1, prices: [120, 300, 700] },
  { id: 'sign', group: 'shop', name: 'uSign', desc: 'uSignD', day: 1, prices: [150, 400, 900] },
  { id: 'heart', group: 'shop', name: 'uHeart', desc: 'uHeartD', day: 1, prices: [500] },
  { id: 'knife', group: 'shop', name: 'uKnife', desc: 'uKnifeD', day: 1, prices: [350, 800] },
];

export function perksFor(levels: Record<string, number>): Perks {
  const level = (id: Upgrade['id']) => levels[id] ?? 0;
  const pick = (values: number[], id: Upgrade['id']) => values[Math.min(level(id), values.length - 1)];
  return {
    patienceBonus: level('stool') * 0.1,
    tipBonus: level('sign') * 0.15,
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
  day >= u.day && (u.prices[levels[u.id] ?? 0] ?? Infinity) <= coins;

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
