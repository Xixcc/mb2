import type { TextKey } from './i18n';

/** Skor yükseldikçe kedi evin üst katlarına çıkar: "bir sonraki odayı göreyim" hedefi. */
export interface Room {
  name: TextKey;
  wall: string;
  stripe: string;
  trim: string;
}

export const ROOM_SIZE = 40;

export const ROOMS: readonly Room[] = [
  { name: 'rSalon', wall: '#ffd9a8', stripe: '#ffcb8c', trim: '#c9744a' },
  { name: 'rMutfak', wall: '#bdeedb', stripe: '#a5e3cb', trim: '#3f9e83' },
  { name: 'rCocuk', wall: '#cfd8ff', stripe: '#bcc7fb', trim: '#6a72c9' },
  { name: 'rBanyo', wall: '#bfe9ff', stripe: '#a6dcf8', trim: '#3d8fc0' },
  { name: 'rCati', wall: '#e8c7a0', stripe: '#dcb387', trim: '#8a5a3b' },
  { name: 'rGok', wall: '#6d5fc0', stripe: '#7b6ccd', trim: '#2f2670' },
];

export function roomIndex(score: number): number {
  return Math.floor(score / ROOM_SIZE);
}

export function roomFor(score: number): Room {
  return ROOMS[roomIndex(score) % ROOMS.length];
}
