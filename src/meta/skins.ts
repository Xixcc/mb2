import type { TextKey } from './i18n';

export interface Cat {
  id: string;
  name: TextKey;
  price: number;
  fur: string;
  belly: string;
  eye: string;
  stripe?: string;
  patch?: [string, string];
  points?: string;
  hat?: 'crown' | 'helmet';
  /** Parayla satılan pakete özel; balıkla alınamaz. */
  premium?: boolean;
}

export const CATS: readonly Cat[] = [
  { id: 'tekir', name: 'cTekir', price: 0, fur: '#ffa843', belly: '#fff0d6', eye: '#8ddb5a', stripe: '#d9701f' },
  { id: 'duman', name: 'cDuman', price: 120, fur: '#9aa3b8', belly: '#eef0f6', eye: '#ffd23f', stripe: '#6d7690' },
  { id: 'gece', name: 'cGece', price: 250, fur: '#4a3f5c', belly: '#6d5f82', eye: '#ffe14d' },
  { id: 'pamuk', name: 'cPamuk', price: 400, fur: '#fffaf2', belly: '#ffffff', eye: '#59c3ff' },
  { id: 'boncuk', name: 'cBoncuk', price: 700, fur: '#f6e3c5', belly: '#fff6e6', eye: '#59a8ff', points: '#7a5443' },
  { id: 'alaca', name: 'cAlaca', price: 1000, fur: '#fff6ea', belly: '#ffffff', eye: '#8ddb5a', patch: ['#f08a2c', '#4a3f5c'] },
  { id: 'pasa', name: 'cPasa', price: 2000, fur: '#ffd9a0', belly: '#fff3da', eye: '#8ddb5a', stripe: '#e8a94f', hat: 'crown' },
  { id: 'astro', name: 'cAstro', price: 0, fur: '#c9b8ff', belly: '#f3efff', eye: '#ffd23f', hat: 'helmet', premium: true },
];

export function catById(id: string): Cat {
  return CATS.find((c) => c.id === id) ?? CATS[0];
}
