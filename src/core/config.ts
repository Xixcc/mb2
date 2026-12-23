/** Oyun dengesi tek yerde. Test penceresi bu değerleri canlı değiştirir. */
export const TUNING = {
  patienceStart: 15,
  patienceMin: 12.5,
  patiencePerDay: 0.3,
  patiencePerItem: 2,
  /** Sabrın bu oranı kaldıysa "jet servis". */
  fastRatio: 0.55,
  feverCombo: 5,
  feverDuration: 8,
  feverPatienceDrain: 0.4,
  arrivalDelay: 0.5,
  slots: 3,
  hearts: 3,
  grillFromDay: 2,
  grillShare: 0.4,
  grillSlots: 2,
  grillTime: 3,
  /** Piştikten sonra yanmadan önceki süre. */
  grillWindow: 7,
  grillBonus: 1.4,
  /** Ekmek arası isteyenlerin oranı. */
  loafShare: 0.3,
};

/** Kuralı değiştiren özel günler. */
export type DayEvent = 'mac' | 'teftis';

export function dayEvent(day: number): DayEvent | null {
  if (day >= 5 && day % 5 === 0) return 'mac';
  if (day >= 7 && day % 5 === 2) return 'teftis';
  return null;
}

export const INGREDIENTS = ['ekmek', 'et', 'domates', 'sogan', 'patates', 'tursu', 'sos', 'ayran', 'biber'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];
/** Tezgâhtaki düğmeler. */
export const FILLINGS = INGREDIENTS.filter((i) => i !== 'ekmek');

const UNLOCK_DAY: Record<Ingredient, number> = {
  ekmek: 7, et: 1, domates: 1, sogan: 1, patates: 2, tursu: 3, sos: 4, ayran: 6, biber: 8,
};

export function unlockDay(i: Ingredient): number {
  return UNLOCK_DAY[i];
}

export interface DayPlan {
  ingredients: Ingredient[];
  customers: number;
  minItems: number;
  maxItems: number;
  patience: number;
}

export function dayPlan(day: number): DayPlan {
  return {
    // Ekmek arası malzeme değil, sarma biçimi: ayrı seçilir.
    ingredients: FILLINGS.filter((i) => UNLOCK_DAY[i] <= day),
    customers: Math.min(14, 8 + Math.floor(day / 2)) + (dayEvent(day) === 'mac' ? 2 : 0),
    minItems: 2,
    maxItems: Math.min(5, 3 + Math.floor(day / 5)),
    patience: Math.max(TUNING.patienceMin, TUNING.patienceStart - (day - 1) * TUNING.patiencePerDay),
  };
}
