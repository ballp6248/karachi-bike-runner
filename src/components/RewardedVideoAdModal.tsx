import React, { useEffect, useRef } from 'react';
import { showRealRewardedDiamondAd } from '../game/adsConfig';
import { sound } from '../game/sound';

interface RewardedVideoAdModalProps {
  open: boolean;
  onRewardEarned: () => void;
  onClosedEarly: () => void;
  onClose: () => void;
}

/**
 * Ad #2 — Real Google AdMob Rewarded Video Ad controller (Diamond / Royal Pass Page ONLY).
 *
 * - Loads and plays a real Rewarded Ad via Google Mobile Ads SDK using REWARDED_DIAMOND_AD_UNIT_ID.
 * - Grants +1 Diamond strictly after the SDK confirms the full video was watched.
 * - Grants 0 Diamonds if closed early or if the ad fails to load.
 * - Renders NOTHING on screen (no fake video player, no Ad Unit ID text, no empty box).
 */
export const RewardedVideoAdModal: React.FC<RewardedVideoAdModalProps> = ({
  open,
  onRewardEarned,
  onClosedEarly,
  onClose,
}) => {
  const runningRef = useRef(false);
  const onRewardEarnedRef = useRef(onRewardEarned);
  onRewardEarnedRef.current = onRewardEarned;
  const onClosedEarlyRef = useRef(onClosedEarly);
  onClosedEarlyRef.current = onClosedEarly;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || runningRef.current) return;
    runningRef.current = true;
    let cancelled = false;

    void (async () => {
      const result = await showRealRewardedDiamondAd();
      runningRef.current = false;
      if (cancelled) return;

      if (result === 'rewarded') {
        sound.playRewardCelebration();
        onRewardEarnedRef.current();
      } else if (result === 'closed_early') {
        onClosedEarlyRef.current();
      }
      // On 'failed', show nothing — no fake modal, no Ad Unit ID text, no empty box (0 Diamonds)
      onCloseRef.current();
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  return null;
};
