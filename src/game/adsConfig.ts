import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

/**
 * Karachi Bike Runner — Real Google Mobile Ads (AdMob) SDK Integration (STRICTLY 2 ADS ONLY)
 *
 * Uses @capacitor-community/admob wrapping the native Google Mobile Ads SDK
 * (Android: com.google.android.gms:play-services-ads, iOS: Google-Mobile-Ads-SDK).
 *
 * 1. Main Screen Bottom Banner (320x50): ca-app-pub-1038655615286856/1881000713
 * 2. Diamond / Royal Pass Rewarded Ad:   ca-app-pub-1038655615286856/3820768348
 *
 * IMPORTANT: Never render placeholder boxes or Ad Unit ID text on screen if an ad fails to load.
 */

export const ADMOB_CONFIG = {
  /** Real Google AdMob App ID (also configured in android/app/src/main/AndroidManifest.xml) */
  APP_ID:
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_ADMOB_APP_ID) ||
    'ca-app-pub-1038655615286856~2535606834',

  /** Ad #1: Real 320x50 Banner Ad — Main Screen Bottom ONLY */
  BANNER_AD_UNIT_ID: 'ca-app-pub-1038655615286856/1881000713',

  /** Ad #2: Real Rewarded Video Ad — Diamond / Royal Pass Page ONLY */
  REWARDED_DIAMOND_AD_UNIT_ID: 'ca-app-pub-1038655615286856/3820768348',

  /** Reward granted strictly after watching the full rewarded video */
  REWARDED_DIAMOND_AMOUNT: 1,
} as const;

let mobileAdsInitPromise: Promise<boolean> | null = null;

function isNativeMobileAdsAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('AdMob');
  } catch {
    return false;
  }
}

/**
 * Initializes the real Google Mobile Ads SDK once on app startup.
 * Safe no-op returning false in non-native web browsers where Google Mobile Ads SDK is unavailable.
 */
export function initializeMobileAds(): Promise<boolean> {
  if (mobileAdsInitPromise) return mobileAdsInitPromise;

  mobileAdsInitPromise = (async () => {
    if (!isNativeMobileAdsAvailable()) {
      return false;
    }
    try {
      await AdMob.initialize({
        initializeForTesting: false,
      });
      return true;
    } catch {
      mobileAdsInitPromise = null;
      return false;
    }
  })();

  return mobileAdsInitPromise;
}

export interface BannerLifecycleCallbacks {
  onLoaded: () => void;
  onFailed: () => void;
}

/**
 * Loads and displays a real 320x50 Google AdMob Banner Ad fixed at the bottom of the Main Screen.
 * Returns a cleanup function that removes listeners and destroys the banner when leaving Main Screen.
 * If the SDK is unavailable or the banner fails to load, calls onFailed() and displays NOTHING.
 */
export function mountMainScreenBannerAd(callbacks: BannerLifecycleCallbacks): () => void {
  let disposed = false;
  const handles: PluginListenerHandle[] = [];

  void (async () => {
    const initialized = await initializeMobileAds();
    if (disposed || !initialized) {
      if (!disposed) callbacks.onFailed();
      return;
    }

    try {
      const loadedHandle = await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        if (!disposed) callbacks.onLoaded();
      });
      handles.push(loadedHandle);

      const failedHandle = await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        if (!disposed) callbacks.onFailed();
      });
      handles.push(failedHandle);

      if (disposed) {
        handles.forEach((h) => void h.remove());
        return;
      }

      await AdMob.showBanner({
        adId: ADMOB_CONFIG.BANNER_AD_UNIT_ID,
        adSize: BannerAdSize.BANNER, // Standard 320x50 banner
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: false,
      });
    } catch {
      if (!disposed) callbacks.onFailed();
    }
  })();

  return () => {
    disposed = true;
    handles.forEach((h) => {
      try {
        void h.remove();
      } catch {
        // Ignore listener removal errors
      }
    });
    if (isNativeMobileAdsAvailable()) {
      try {
        void AdMob.removeBanner();
      } catch {
        // Ignore cleanup errors
      }
    }
  };
}

export type RewardedAdResult = 'rewarded' | 'closed_early' | 'failed';

/**
 * Loads and displays a real Google AdMob Rewarded Video Ad using REWARDED_DIAMOND_AD_UNIT_ID.
 * - Returns 'rewarded' ONLY when the SDK confirms the full video reward was earned (+1 Diamond).
 * - Returns 'closed_early' if the user dismisses the ad before earning the reward (0 Diamonds).
 * - Returns 'failed' if the SDK is unavailable or the ad fails to load (show nothing, 0 Diamonds).
 */
export async function showRealRewardedDiamondAd(): Promise<RewardedAdResult> {
  const initialized = await initializeMobileAds();
  if (!initialized) {
    return 'failed';
  }

  const handles: PluginListenerHandle[] = [];
  let earnedReward = false;

  const cleanupListeners = () => {
    handles.forEach((h) => {
      try {
        void h.remove();
      } catch {
        // Ignore listener cleanup errors
      }
    });
  };

  try {
    const rewardHandle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
      earnedReward = true;
    });
    handles.push(rewardHandle);

    await AdMob.prepareRewardVideoAd({
      adId: ADMOB_CONFIG.REWARDED_DIAMOND_AD_UNIT_ID,
      isTesting: false,
    });

    const rewardItem = await AdMob.showRewardVideoAd({
      adId: ADMOB_CONFIG.REWARDED_DIAMOND_AD_UNIT_ID,
    });

    cleanupListeners();

    if (earnedReward || (rewardItem && Number(rewardItem.amount) > 0)) {
      return 'rewarded';
    }
    return 'closed_early';
  } catch {
    cleanupListeners();
    return earnedReward ? 'rewarded' : 'failed';
  }
}
