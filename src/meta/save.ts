import { Preferences } from '@capacitor/preferences';

export interface Mission {
  kind: 'serve' | 'fast' | 'fever' | 'day' | 'coin';
  target: number;
  progress: number;
  reward: number;
}

export interface SaveData {
  version: 1;
  coins: number;
  /** Sıradaki oynanacak gün. */
  day: number;
  /** Dükkânın büyüme aşaması (VENUES sırası). */
  venue: number;
  nightBest: number;
  nightDay: string;
  nightToday: number;
  shifts: number;
  upgrades: Record<string, number>;
  /** Gün numarası -> en iyi yıldız sayısı. */
  stars: Record<string, number>;
  /** Açılan yıldız sandığı sayısı. */
  chests: number;
  /** Müdavim -> toplam servis. */
  friends: Record<string, number>;
  stats: Record<string, number>;
  /** Başarım -> alınan basamak. */
  achieved: Record<string, number>;
  boosters: Record<string, number>;
  owned: string[];
  awning: string;
  removeAds: boolean;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  lastGiftDay: string;
  giftStreak: number;
  missions: Mission[];
  missionTier: number;
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    coins: 0,
    day: 1,
    venue: 0,
    nightBest: 0,
    nightDay: '',
    nightToday: 0,
    shifts: 0,
    upgrades: {},
    stars: {},
    chests: 0,
    friends: {},
    stats: {},
    achieved: {},
    boosters: { cay: 2, cirak: 1 },
    owned: ['kirmizi'],
    awning: 'kirmizi',
    removeAds: false,
    sound: true,
    music: true,
    haptics: true,
    lastGiftDay: '',
    giftStreak: 0,
    missions: [],
    missionTier: 0,
  };
}

/** Bozuk ya da eski kayıt oyunu çökertmesin: yalnızca tipi tutan alanları al. */
export function parseSave(raw: string | null): SaveData {
  const save = defaultSave();
  if (!raw) return save;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const target = save as unknown as Record<string, unknown>;
    for (const key of Object.keys(target)) {
      const value = data[key];
      const current = target[key];
      if (typeof value === typeof current && Array.isArray(value) === Array.isArray(current)) {
        target[key] = value;
      }
    }
    save.version = 1;
  } catch {
    return defaultSave();
  }
  return save;
}

const KEY = 'durumcu.save';

/** Depolama engelliyse (gizli sekme, kum havuzu) oyun yine de açılmalı. */
export async function loadSave(): Promise<SaveData> {
  try {
    return parseSave((await Preferences.get({ key: KEY })).value);
  } catch {
    return defaultSave();
  }
}

export function writeSave(save: SaveData): Promise<void> {
  return Preferences.set({ key: KEY, value: JSON.stringify(save) }).catch(() => {});
}
