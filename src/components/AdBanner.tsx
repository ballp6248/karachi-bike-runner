import React, { useEffect, useState } from 'react';
import { mountMainScreenBannerAd } from '../game/adsConfig';

/**
 * Ad #1 — Real Google AdMob 320x50 Banner Ad (MAIN SCREEN ONLY).
 *
 * - Loads a real native 320x50 Banner Ad fixed at the bottom via Google Mobile Ads SDK.
 * - Automatically removes the banner when navigating away from the Main Screen.
 * - If the ad fails to load or the native SDK is unavailable, renders NOTHING
 *   (zero Ad Unit ID text, zero empty box, zero placeholder).
 */
export const AdBanner: React.FC = () => {
  const [bannerLoaded, setBannerLoaded] = useState(false);

  useEffect(() => {
    const unmountBanner = mountMainScreenBannerAd({
      onLoaded: () => setBannerLoaded(true),
      onFailed: () => setBannerLoaded(false),
    });

    return () => {
      setBannerLoaded(false);
      unmountBanner();
    };
  }, []);

  if (!bannerLoaded) {
    return null;
  }

  // Transparent 50px reservation ONLY while a real 320x50 native AdMob Banner is actively displayed
  return <div aria-hidden="true" className="shrink-0 w-full h-[50px] pointer-events-none" />;
};
