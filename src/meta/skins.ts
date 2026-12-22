export interface Skin {
  id: string;
  name: string;
  price: number;
  color: string;
  trail: string;
  /** Parayla satılan pakete özel; parça ile alınamaz. */
  premium?: boolean;
}

export const SKINS: readonly Skin[] = [
  { id: 'volt', name: 'Volt', price: 0, color: '#7df9ff', trail: '#00b7ff' },
  { id: 'lime', name: 'Lime', price: 120, color: '#d7ff5e', trail: '#38e07b' },
  { id: 'ember', name: 'Ember', price: 250, color: '#ffd166', trail: '#ff5d3a' },
  { id: 'candy', name: 'Candy', price: 400, color: '#ffc2f0', trail: '#ff3ea5' },
  { id: 'ultra', name: 'Ultra', price: 700, color: '#e3c6ff', trail: '#8b3dff' },
  { id: 'ice', name: 'Ice', price: 1000, color: '#ffffff', trail: '#9fd8ff' },
  { id: 'gold', name: 'Gold', price: 2000, color: '#fff3b0', trail: '#ffb300' },
  { id: 'comet', name: 'Comet', price: 0, color: '#ffffff', trail: '#ff2d6f', premium: true },
];

export function skinById(id: string): Skin {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
