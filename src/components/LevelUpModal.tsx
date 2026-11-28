import React, { useEffect, useState } from 'react';
import { Coins, Sparkles, Star } from 'lucide-react';
import { sound } from '../game/sound';
import { CoinRainOverlay } from './CoinEffects';

interface LevelUpModalProps {
  newLevel: number;
  coinsRewarded: number;
  onClose: () => void;
  onTriggerConfetti: () => void;
}

/**
 * Celebration popup displayed whenever the player fills their Level Bar (1,000 XP)
 * and reaches a new Career Level (+50 Coins Reward per level up).
 */
export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  newLevel,
  coinsRewarded,
  onClose,
  onTriggerConfetti,
}) => {
  const [coinRainKey, setCoinRainKey] = useState(1);

  useEffect(() => {
    sound.playRewardCelebration();
    onTriggerConfetti();
  }, [newLevel, onTriggerConfetti]);

  const handleContinue = () => {
    sound.playTap();
    setCoinRainKey((k) => k + 1);
    onClose();
  };

  return (
    <>
      <CoinRainOverlay triggerKey={coinRainKey} />

      <div
        className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="level-up-modal-title"
      >
        <div className="animate-prize-zoom relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-gradient-to-b from-[#091815] via-[#0F1F29] to-[#08101C] text-white p-6 border-2 border-emerald-400/80 shadow-[0_0_55px_rgba(16,185,129,0.5)] text-center overflow-hidden">
          <div
            className="absolute -top-14 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full pointer-events-none opacity-45"
            style={{
              background:
                'radial-gradient(circle, rgba(52,211,153,0.7) 0%, rgba(0,0,0,0) 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-emerald-300">
              <Sparkles className="w-4 h-4" />
              <span>NEW LEVEL REACHED</span>
              <Sparkles className="w-4 h-4" />
            </div>

            <div className="my-4 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 via-green-500 to-teal-700 p-[3px] shadow-[0_0_30px_rgba(52,211,153,0.75)]">
                <div className="w-full h-full rounded-full bg-slate-950/90 flex flex-col items-center justify-center border border-emerald-300/60">
                  <Star className="w-5 h-5 text-amber-300 fill-amber-300 mb-0.5" />
                  <span className="font-display font-black text-3xl text-emerald-300 leading-none tabular-nums">
                    {newLevel}
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-300 mt-0.5">
                    LEVEL
                  </span>
                </div>
              </div>
            </div>

            <h2
              id="level-up-modal-title"
              className="font-display font-black text-2xl sm:text-3xl tracking-tight leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            >
              Level Up! You Are Now{' '}
              <span className="text-emerald-300">Level {newLevel}</span>
            </h2>

            <div className="mt-4 rounded-2xl bg-slate-900/90 border border-amber-400/50 p-3.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                LEVEL UP REWARD ADDED
              </div>
              <div className="mt-1.5 text-lg font-black text-amber-300 flex items-center justify-center gap-2">
                <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                <span>+{coinsRewarded.toLocaleString()} Coins Reward</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinue}
              className="mt-5 w-full py-3 rounded-2xl bg-gradient-to-b from-emerald-400 to-green-600 hover:brightness-110 text-slate-950 font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#14532D] active:translate-y-0.5 transition-all cursor-pointer"
            >
              Collect & Continue
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
