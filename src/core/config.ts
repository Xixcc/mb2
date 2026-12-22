/** Oyun dengesi tek yerde. Test penceresi bu değerleri canlı değiştirir. */
export const TUNING = {
  patienceStart: 18,
  patienceMin: 8,
  patiencePerDay: 0.6,
  patiencePerItem: 1.4,
  /** Sabrın bu oranı kaldıysa "jet servis". */
  fastRatio: 0.55,
  feverCombo: 5,
  feverDuration: 8,
  feverPatienceDrain: 0.4,
  arrivalDelay: 1.1,
  slots: 3,
  hearts: 3,
};

export const INGREDIENTS = ['et', 'domates', 'sogan', 'patates', 'tursu', 'sos', 'ayran', 'biber'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

const UNLOCK_DAY: Record<Ingredient, number> = {
  et: 1, domates: 1, sogan: 1, patates: 2, tursu: 3, sos: 4, ayran: 6, biber: 8,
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
    ingredients: INGREDIENTS.filter((i) => UNLOCK_DAY[i] <= day),
    customers: Math.min(18, 5 + day),
    minItems: day < 3 ? 1 : 2,
    maxItems: Math.min(6, 2 + Math.floor(day / 2)),
    patience: Math.max(TUNING.patienceMin, TUNING.patienceStart - (day - 1) * TUNING.patiencePerDay),
  };
}
