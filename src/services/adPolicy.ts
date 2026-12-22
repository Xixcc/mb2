/** Geçiş reklamı ne zaman gösterilir? Gelir ile oyuncuyu kaçırmama dengesi. */
export const AD_POLICY = {
  freeRuns: 3,
  everyNthRun: 3,
  minGapMs: 90_000,
  /** Çok kısa koşuların ardından reklam gösterme. */
  minRunSeconds: 8,
} as const;

export interface AdContext {
  totalRuns: number;
  runsSinceAd: number;
  msSinceAd: number;
  runSeconds: number;
  removeAds: boolean;
  watchedRewarded: boolean;
}

export function shouldShowInterstitial(c: AdContext): boolean {
  return (
    !c.removeAds &&
    !c.watchedRewarded &&
    c.totalRuns > AD_POLICY.freeRuns &&
    c.runsSinceAd >= AD_POLICY.everyNthRun &&
    c.msSinceAd >= AD_POLICY.minGapMs &&
    c.runSeconds >= AD_POLICY.minRunSeconds
  );
}
