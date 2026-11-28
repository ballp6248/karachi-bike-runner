import React from 'react';
import { Trophy } from 'lucide-react';
import { AchievementSpec } from '../game/achievements';
import { TitleBadge } from './TitleBadge';

interface AchievementToastProps {
  achievement: AchievementSpec | null;
}

/**
 * Non-blocking 3-second top slide-in banner shown whenever any Achievement unlocks
 * during active gameplay:
 * "Achievement Unlocked! You Got Title - [Title Name] + [Gift]"
 */
export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement }) => {
  if (!achievement) return null;

  return (
    <div
      key={achievement.id}
      className="fixed top-[max(12px,env(safe-area-inset-top))] left-1/2 z-[70] pointer-events-none w-[calc(100%-24px)] max-w-md animate-achievement-toast"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-2xl bg-gradient-to-r from-slate-950/95 via-amber-950/95 to-slate-950/95 border-2 border-yellow-300 shadow-[0_8px_28px_rgba(250,204,21,0.45)] px-3.5 py-2.5 flex items-center gap-2.5 text-white backdrop-blur-md">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 text-amber-950 border border-yellow-100 flex items-center justify-center shrink-0 shadow-sm">
          <Trophy className="w-5 h-5 fill-amber-950/25" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] sm:text-xs font-black text-yellow-300 leading-tight">
            Achievement Unlocked! You Got Title -{' '}
            <TitleBadge spec={achievement} variant="inline" />
          </div>
          <div className="text-[10px] font-bold text-emerald-300 truncate mt-0.5">
            + {achievement.rewardLabel}
          </div>
        </div>
      </div>
    </div>
  );
};
