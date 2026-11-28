import React from 'react';
import { Trophy, X } from 'lucide-react';
import {
  AchievementProgressItem,
  AchievementsState,
  EquippedTitleId,
  getAchievementsWithProgress,
} from '../game/achievements';
import { sound } from '../game/sound';
import { AnimatedCoinsValue, SpinningCoin3D } from './CoinEffects';
import { AchievementsListView } from './AchievementsListView';

interface AchievementsModalProps {
  achievements: AchievementsState;
  walletCoins: number;
  onClaimAchievement: (item: AchievementProgressItem) => void;
  onApplyTitle: (titleId: EquippedTitleId | null) => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievements,
  walletCoins,
  onClaimAchievement,
  onApplyTitle,
  onTriggerConfetti,
  onClose,
}) => {
  const items = getAchievementsWithProgress(achievements);
  const completedCount = items.filter((it) => it.unlocked).length;
  const totalCount = items.length;
  const overallPct = Math.round((completedCount / totalCount) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-title"
    >
      <div
        className="relative w-full max-w-lg max-h-[92dvh] flex flex-col rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-2 border-amber-400/85 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="shrink-0 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 px-4 py-3 text-slate-950 border-b-2 border-yellow-200/80">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-slate-950 text-amber-300 border-2 border-yellow-100 shadow-md flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 fill-amber-400" />
              </div>
              <div className="min-w-0">
                <h2
                  id="achievements-modal-title"
                  className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight leading-none"
                >
                  ACHIEVEMENTS
                </h2>
                <p className="text-[11px] sm:text-xs font-black text-amber-950/90 leading-tight mt-0.5">
                  {completedCount}/{totalCount} Completed · {overallPct}%
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/90 border border-yellow-200 text-amber-300 shadow-sm">
                <SpinningCoin3D size="sm" />
                <AnimatedCoinsValue
                  value={walletCoins}
                  className="text-xs sm:text-sm font-black tabular-nums"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onClose();
                }}
                aria-label="Close Achievements"
                className="w-9 h-9 rounded-full bg-slate-950/20 hover:bg-slate-950/35 flex items-center justify-center text-slate-950 cursor-pointer active:scale-95 transition-transform"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* SCROLLABLE 30 ACHIEVEMENTS LIST */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
          <AchievementsListView
            achievements={achievements}
            onApplyTitle={onApplyTitle}
            onClaimAchievement={onClaimAchievement}
            onTriggerConfetti={onTriggerConfetti}
          />
        </div>
      </div>
    </div>
  );
};
