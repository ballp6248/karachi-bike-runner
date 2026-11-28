import React, { useEffect, useState } from 'react';
import { Award, Gift, Sparkles, Trophy } from 'lucide-react';
import { AchievementId, AchievementSpec, TIER_LABELS } from '../game/achievements';
import { sound } from '../game/sound';
import { TitleBadge } from './TitleBadge';
import { CoinRainOverlay } from './CoinEffects';

interface AchievementUnlockModalProps {
  achievement: AchievementSpec;
  onApplyTitle: (id: AchievementId) => void;
  onClose: () => void;
  onTriggerConfetti: () => void;
}

/**
 * Celebration popup shown whenever a player completes an Achievement:
 * "Achievement Unlocked! You Got Title - [Title Name] + [Gift]"
 */
export const AchievementUnlockModal: React.FC<AchievementUnlockModalProps> = ({
  achievement,
  onApplyTitle,
  onClose,
  onTriggerConfetti,
}) => {
  const [coinRainKey, setCoinRainKey] = useState(1);
  const tierMeta = TIER_LABELS[achievement.tier];

  useEffect(() => {
    sound.playRewardCelebration();
    onTriggerConfetti();
  }, [achievement.id, onTriggerConfetti]);

  const handleApplyAndClose = () => {
    sound.playTap();
    setCoinRainKey((k) => k + 1);
    onApplyTitle(achievement.id);
    onClose();
  };

  const handleJustClose = () => {
    sound.playTap();
    onClose();
  };

  return (
    <>
      <CoinRainOverlay triggerKey={coinRainKey} />

      <div
        className="fixed inset-0 z-[66] flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-unlock-title"
      >
        <div className="animate-prize-zoom relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1B2540] to-[#0B1120] text-white p-6 border-2 border-amber-400/80 shadow-[0_0_55px_rgba(250,204,21,0.45)] text-center overflow-hidden">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>ACHIEVEMENT UNLOCKED!</span>
              <Sparkles className="w-4 h-4" />
            </div>

            <div className="my-3.5 flex items-center justify-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 text-amber-950 border-2 border-yellow-100 shadow-[0_0_28px_rgba(250,204,21,0.7)] flex items-center justify-center">
                <Trophy className="w-10 h-10 fill-amber-950/25" />
              </div>
            </div>

            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider mb-2.5">
              <span className={tierMeta.badgeClass + ' px-2 py-0.5 rounded-full border'}>
                {tierMeta.name}
              </span>
            </div>

            <h2
              id="achievement-unlock-title"
              className="text-sm sm:text-base font-black text-slate-100 leading-snug"
            >
              Achievement Unlocked! You Got Title -{' '}
              <span className="text-amber-300">{achievement.titleName}</span> +{' '}
              <span className="text-emerald-300">{achievement.rewardLabel}</span>
            </h2>

            <div className="mt-3 py-2.5 px-3 rounded-2xl bg-slate-950/85 border border-white/15 flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                NEW TITLE UNLOCKED
              </span>
              <TitleBadge spec={achievement} variant="menu" />
            </div>

            <div className="mt-3 rounded-2xl bg-emerald-950/55 border border-emerald-400/50 p-3 flex items-center justify-center gap-2 text-xs sm:text-sm font-black text-emerald-200">
              <Gift className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Gift Received: {achievement.rewardLabel}</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleApplyAndClose}
                className="py-3 px-3 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 text-amber-950 font-black text-xs uppercase tracking-wider shadow-[0_4px_0_#92400E] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <Award className="w-4 h-4" />
                <span>Apply Title</span>
              </button>
              <button
                type="button"
                onClick={handleJustClose}
                className="py-3 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white border border-white/15 font-black text-xs uppercase tracking-wider active:translate-y-0.5 transition-all cursor-pointer"
              >
                Awesome
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
