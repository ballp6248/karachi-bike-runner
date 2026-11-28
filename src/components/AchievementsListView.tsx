import React, { useMemo, useState } from 'react';
import { Award, Check, Gift, Lock, Trophy } from 'lucide-react';
import {
  AchievementProgressItem,
  AchievementsState,
  EquippedTitleId,
  TIER_LABELS,
  TitleTier,
  getAchievementById,
  getAchievementsWithProgress,
} from '../game/achievements';
import { sound } from '../game/sound';
import { TitleBadge } from './TitleBadge';

interface AchievementsListViewProps {
  achievements: AchievementsState;
  onApplyTitle: (titleId: EquippedTitleId | null) => void;
  onClaimAchievement?: (item: AchievementProgressItem) => void;
  onTriggerConfetti?: () => void;
}

const TIER_FILTER_OPTIONS: { key: 'all' | TitleTier; label: string }[] = [
  { key: 'all', label: 'All (30)' },
  { key: 1, label: 'Easy' },
  { key: 2, label: 'Medium' },
  { key: 3, label: 'Hard' },
  { key: 4, label: 'Very Hard' },
  { key: 5, label: 'Impossible' },
];

export const AchievementsListView: React.FC<AchievementsListViewProps> = ({
  achievements,
  onApplyTitle,
  onClaimAchievement,
  onTriggerConfetti,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | TitleTier>('all');

  const allItems = useMemo(() => getAchievementsWithProgress(achievements), [achievements]);
  const completedCount = useMemo(() => allItems.filter((it) => it.unlocked).length, [allItems]);
  const overallPct = Math.round((completedCount / allItems.length) * 100);
  const equippedSpec = getAchievementById(achievements.equippedTitleId);

  const visibleItems = useMemo(() => {
    const filtered =
      tierFilter === 'all' ? allItems : allItems.filter((item) => item.tier === tierFilter);
    return filtered;
  }, [allItems, tierFilter]);

  const handleApply = (item: AchievementProgressItem) => {
    if (!item.unlocked) return;
    sound.playTap();
    if (item.canClaim && onClaimAchievement) {
      onClaimAchievement(item);
      onTriggerConfetti?.();
    }
    onApplyTitle(item.isApplied ? null : item.id);
  };

  const handleClaim = (item: AchievementProgressItem) => {
    if (!item.canClaim || !onClaimAchievement) return;
    onClaimAchievement(item);
    sound.playRewardCelebration();
    onTriggerConfetti?.();
  };

  return (
    <div className="space-y-3">
      {/* Overall Progress & Active Applied Title Banner */}
      <div className="rounded-2xl bg-slate-900/90 border border-amber-400/35 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wide text-amber-300">
                30 Achievements & Titles
              </div>
              <div className="text-[11px] font-bold text-slate-300">
                Completed {completedCount}/{allItems.length} ({overallPct}%)
              </div>
            </div>
          </div>

          {achievements.equippedTitleId ? (
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onApplyTitle(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-[10px] font-black text-slate-300 cursor-pointer shrink-0"
            >
              Remove Title
            </button>
          ) : null}
        </div>

        <div className="w-full h-2 rounded-full bg-slate-950 border border-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-yellow-300 to-amber-400 transition-[width] duration-300"
            style={{ width: `${Math.max(completedCount > 0 ? 4 : 0, overallPct)}%` }}
          />
        </div>

        {/* Active Title Display */}
        <div className="rounded-xl bg-slate-950/85 border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">
            Active Title:
          </span>
          {equippedSpec ? (
            <TitleBadge spec={equippedSpec} variant="profile" />
          ) : achievements.equippedTitleId === 'weekly-king' ? (
            <TitleBadge titleId="weekly-king" variant="profile" />
          ) : (
            <span className="text-[11px] font-bold text-slate-500">
              None Applied — Unlock & Apply Any Title
            </span>
          )}
        </div>

        {/* Special Unlocked Weekly Tournament 1st Place Title */}
        {achievements.unlockedTitles.includes('Weekly King') && (
          <div className="rounded-xl bg-gradient-to-r from-amber-950/80 via-yellow-900/35 to-amber-950/80 border border-yellow-400/65 px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <TitleBadge titleId="weekly-king" variant="profile" />
              <div className="text-[10px] font-bold text-amber-200/85">
                Weekly Tournament 1st Place Title
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onApplyTitle(
                  achievements.equippedTitleId === 'weekly-king' ? null : 'weekly-king'
                );
              }}
              className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer shrink-0 ${
                achievements.equippedTitleId === 'weekly-king'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-amber-400 hover:bg-amber-300 text-amber-950'
              }`}
            >
              {achievements.equippedTitleId === 'weekly-king' ? 'APPLIED ✓' : 'APPLY'}
            </button>
          </div>
        )}
      </div>

      {/* Tier Filter Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {TIER_FILTER_OPTIONS.map((opt) => {
          const active = tierFilter === opt.key;
          return (
            <button
              key={String(opt.key)}
              type="button"
              onClick={() => {
                sound.playTap();
                setTierFilter(opt.key);
              }}
              className={`py-1.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wide border cursor-pointer transition-all truncate ${
                active
                  ? 'bg-amber-400 text-amber-950 border-yellow-200 shadow-sm'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Achievements Cards List */}
      <div className="space-y-2.5">
        {visibleItems.map((item) => {
          const tierMeta = TIER_LABELS[item.tier];
          const isUnlocked = item.unlocked;

          const cardBorderClass = !isUnlocked
            ? 'bg-slate-900/60 border-slate-800/90 opacity-75'
            : item.isApplied
              ? 'bg-gradient-to-r from-emerald-950/75 via-slate-900/95 to-amber-950/55 border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
              : item.tier === 5
                ? 'bg-gradient-to-r from-red-950/65 via-slate-900/95 to-amber-950/45 border-red-500/75 shadow-[0_0_18px_rgba(239,68,68,0.26)]'
                : item.tier === 4
                  ? 'bg-gradient-to-r from-sky-950/65 via-slate-900/95 to-slate-900 border-sky-400/65 shadow-[0_0_14px_rgba(56,189,248,0.2)]'
                  : item.tier === 3
                    ? 'bg-gradient-to-r from-amber-950/55 via-slate-900/95 to-slate-900 border-yellow-400/60'
                    : item.tier === 2
                      ? 'bg-gradient-to-r from-pink-950/45 via-slate-900/95 to-slate-900 border-pink-300/50'
                      : 'bg-slate-800/80 border-slate-500/60';

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-3 border-2 transition-all space-y-2 ${cardBorderClass}`}
            >
              {/* Top Row: Title + Tier Pill + Action Button */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TitleBadge spec={item} variant="card" locked={!isUnlocked} />
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wide ${
                        isUnlocked
                          ? tierMeta.badgeClass
                          : 'bg-slate-900 text-slate-500 border-slate-700'
                      }`}
                    >
                      {tierMeta.name}
                    </span>
                  </div>
                  <p
                    className={`text-xs font-bold mt-0.5 leading-snug ${
                      isUnlocked ? 'text-slate-200' : 'text-slate-400'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                {/* Right Action: APPLY / APPLIED / CLAIM / LOCKED */}
                <div className="shrink-0 flex flex-col items-end gap-1">
                  {item.canClaim && onClaimAchievement ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(item)}
                      className="animate-green-glow px-3 py-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 text-slate-950 border border-emerald-200 font-black text-[10.5px] uppercase tracking-wide cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                    >
                      CLAIM GIFT
                    </button>
                  ) : null}

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => handleApply(item)}
                      className={`px-3 py-1.5 rounded-xl font-black text-[10.5px] uppercase tracking-wide cursor-pointer active:scale-95 transition-all whitespace-nowrap inline-flex items-center gap-1 ${
                        item.isApplied
                          ? 'bg-emerald-500 text-slate-950 border border-emerald-200 shadow-sm'
                          : 'bg-amber-400 hover:bg-amber-300 text-amber-950 border border-yellow-200'
                      }`}
                    >
                      {item.isApplied ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>APPLIED</span>
                        </>
                      ) : (
                        <>
                          <Award className="w-3.5 h-3.5" />
                          <span>APPLY</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-500 font-black text-[10px] uppercase whitespace-nowrap">
                      <Lock className="w-3 h-3" />
                      <span>LOCKED</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-extrabold mb-1">
                  <span className={isUnlocked ? 'text-emerald-300' : 'text-slate-400'}>
                    {item.progressText}
                  </span>
                  <span
                    className={`tabular-nums ${isUnlocked ? 'text-emerald-300' : 'text-slate-500'}`}
                  >
                    {item.pct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 border border-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 bg-gradient-to-r ${
                      isUnlocked ? tierMeta.barClass : 'from-slate-600 to-slate-500'
                    }`}
                    style={{ width: `${Math.max(item.clamped > 0 ? 3 : 0, item.pct)}%` }}
                  />
                </div>
              </div>

              {/* Gift Footer */}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10.5px] font-black">
                <span
                  className={`inline-flex items-center gap-1 ${
                    isUnlocked ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span>Gift: {item.rewardLabel}</span>
                </span>
                {item.claimed && (
                  <span className="text-[9.5px] font-black uppercase text-emerald-400">
                    Gift Claimed ✓
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
