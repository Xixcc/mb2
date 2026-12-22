import {
  AdMob,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

export interface Ads {
  init(): Promise<void>;
  /** true yalnızca kullanıcı ödülü hak ettiyse. */
  showRewarded(): Promise<boolean>;
  showInterstitial(): Promise<void>;
  privacyOptionsRequired(): boolean;
  showPrivacyOptions(): Promise<void>;
}

// Google'ın herkese açık TEST kimlikleri. Gerçek kimlikler derleme anında .env.local'dan gelir.
const TEST_REWARDED = 'ca-app-pub-3940256099942544/5224354917';
const TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712';

class AdMobAds implements Ads {
  private rewardedId = import.meta.env.VITE_ADMOB_REWARDED_ID || TEST_REWARDED;
  private interstitialId = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || TEST_INTERSTITIAL;
  private privacyRequired = false;
  private ready = false;

  async init(): Promise<void> {
    try {
      let consent = await AdMob.requestConsentInfo();
      if (consent.isConsentFormAvailable && !consent.canRequestAds) consent = await AdMob.showConsentForm();
      this.privacyRequired =
        (consent.privacyOptionsRequirementStatus as string) === 'REQUIRED';
      if (!consent.canRequestAds) return;
      await AdMob.initialize();
      this.ready = true;
    } catch (error) {
      console.warn('AdMob başlatılamadı', error);
    }
  }

  async showRewarded(): Promise<boolean> {
    if (!this.ready) return false;
    let rewarded = false;
    const handles = [await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (rewarded = true))];
    let done!: () => void;
    const closed = new Promise<void>((resolve) => (done = resolve));
    handles.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done()));
    handles.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => done()));
    try {
      await AdMob.prepareRewardVideoAd({ adId: this.rewardedId });
      await AdMob.showRewardVideoAd();
      await closed;
    } catch (error) {
      console.warn('Ödüllü reklam gösterilemedi', error);
    } finally {
      for (const h of handles) await h.remove();
    }
    return rewarded;
  }

  async showInterstitial(): Promise<void> {
    if (!this.ready) return;
    let done!: () => void;
    const closed = new Promise<void>((resolve) => (done = resolve));
    const handles = [
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => done()),
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => done()),
    ];
    try {
      await AdMob.prepareInterstitial({ adId: this.interstitialId });
      await AdMob.showInterstitial();
      await closed;
    } catch (error) {
      console.warn('Geçiş reklamı gösterilemedi', error);
    } finally {
      for (const h of handles) await h.remove();
    }
  }

  privacyOptionsRequired(): boolean {
    return this.privacyRequired;
  }

  async showPrivacyOptions(): Promise<void> {
    await AdMob.showPrivacyOptionsForm();
  }
}

/** Sahte reklam yalnızca geliştirme sunucusunda ve test sayfasında. */
const SIMULATE = import.meta.env.DEV || import.meta.env.MODE === 'playtest';

/** Tarayıcıda geliştirme için sahte reklam. Yayın derlemesinde asla ödül vermez. */
class WebAds implements Ads {
  async init(): Promise<void> {}
  async showRewarded(): Promise<boolean> {
    if (!SIMULATE) return false;
    await fakeAd('TEST ÖDÜLLÜ REKLAM');
    return true;
  }
  async showInterstitial(): Promise<void> {
    if (SIMULATE) await fakeAd('TEST GEÇİŞ REKLAMI');
  }
  privacyOptionsRequired(): boolean {
    return false;
  }
  async showPrivacyOptions(): Promise<void> {}
}

function fakeAd(label: string): Promise<void> {
  const el = document.createElement('div');
  el.className = 'fake-ad';
  el.textContent = label;
  document.body.append(el);
  return new Promise((resolve) =>
    setTimeout(() => {
      el.remove();
      resolve();
    }, 900),
  );
}

export function createAds(): Ads {
  return Capacitor.isNativePlatform() ? new AdMobAds() : new WebAds();
}
