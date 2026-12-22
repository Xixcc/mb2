/** Oyun dengesi tek yerde. Birimler: dünya birimi (genişlik 400), saniye. y yukarı doğru artar. */
export const CONFIG = {
  width: 400,
  step: 1 / 120,
  wallMargin: 8,
  sparkRadius: 8,

  orbitRadius: 46,
  orbitSpeedStart: 3.2,
  orbitSpeedMax: 5.0,
  flightSpeed: 720,
  maxFlightTime: 1.6,

  captureRadiusStart: 50,
  captureRadiusMin: 36,
  feverCaptureBonus: 14,
  perfectDistance: 13,

  voidStartSpeed: 14,
  voidMaxSpeed: 62,
  voidStartLag: 330,
  voidMaxLag: 420,
  feverVoidFactor: 0.35,
  /** İlk zıplamaya kadar boşluk yükselmez. */
  voidGraceCaptures: 1,

  feverCombo: 5,
  feverDuration: 6,

  /** Zorluk 0'dan 1'e bu skorda ulaşır. */
  difficultyFullScore: 120,

  movingFromIndex: 10,
  fragileFromIndex: 18,
  minesFromIndex: 26,
  fragileTime: 2.4,
  mineRadius: 11,
} as const;
