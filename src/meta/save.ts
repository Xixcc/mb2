import { Preferences } from '@capacitor/preferences';

export interface Mission {
  kind: 'score' | 'perfect' | 'shard' | 'fever' | 'runs';
  target: number;
  progress: number;
  reward: number;
}

export interface SaveData {
  version: 1;
  shards: number;
  best: number;
  runs: number;
  owned: string[];
  skin: string;
  removeAds: boolean;
  sound: boolean;
  haptics: boolean;
  music: boolean;
  lastGiftDay: string;
  giftStreak: number;
  dailyDay: string;
  dailyBest: number;
  missions: Mission[];
  missionTier: number;
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    shards: 0,
    best: 0,
    runs: 0,
    owned: ['tekir'],
    skin: 'tekir',
    removeAds: false,
    sound: true,
    haptics: true,
    music: true,
    lastGiftDay: '',
    giftStreak: 0,
    dailyDay: '',
    dailyBest: 0,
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

const KEY = 'yumak.save';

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
