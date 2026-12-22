import type { Booster, Perks } from '../core/shift';
import type { TextKey } from './i18n';

export interface Upgrade {
  id: 'stool' | 'sign' | 'heart' | 'knife';
  name: TextKey;
  desc: TextKey;
  /** Her seviyenin fiyatı. */
  prices: readonly number[];
}

export const UPGRADES: readonly Upgrade[] = [
  { id: 'stool', name: 'uStool', desc: 'uStoolD', prices: [120, 300, 700] },
  { id: 'sign', name: 'uSign', desc: 'uSignD', prices: [150, 400, 900] },
  { id: 'heart', name: 'uHeart', desc: 'uHeartD', prices: [500] },
  { id: 'knife', name: 'uKnife', desc: 'uKnifeD', prices: [350, 800] },
];

export function perksFor(levels: Record<string, number>): Perks {
  const level = (id: Upgrade['id']) => levels[id] ?? 0;
  return {
    patienceBonus: level('stool') * 0.1,
    tipBonus: level('sign') * 0.15,
    extraHearts: level('heart'),
    feverComboCut: level('knife'),
  };
}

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
