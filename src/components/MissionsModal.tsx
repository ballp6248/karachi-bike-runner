import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  DailyMissionWithProgress,
  MissionsState,
  WeeklyMissionWithProgress,
  formatMidnightCountdown,
  getActiveDailyMissions,
  getMsUntilLocalMidnight,
  getWeeklyMissionsWithStatus,
} from '../game/missions';
import { sound } from '../game/sound';
import { AnimatedCoinsValue, SpinningCoin3D } from './CoinEffects';

interface MissionsModalProps {
  missions: MissionsState;
  walletCoins: number;
  onClaimDailyMission: (mission: DailyMissionWithProgress) => void;
  onClaimWeeklyMission: (mission: WeeklyMissionWithProgress) => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  walletCoins,
  onClaimDailyMission,
  onClaimWeeklyMission,
  onTriggerConfetti,
  onClose,
}) => {
  const [celebrationReward, setCelebrationReward] = useState<string | null>(null);
  const [midnightMs, setMidnightMs] = useState(() => getMsUntilLocalMidnight());

  useEffect(() => {
    const id = window.setInterval(() => {
      setMidnightMs(getMsUntilLocalMidnight());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const dailyList = getActiveDailyMissions(missions);
  const weeklyList = getWeeklyMissionsWithStatus(missions);

  const handleClaimDaily = (m: DailyMissionWithProgress) => {
    if (!m.completed || m.claimed) return;
    onClaimDailyMission(m);
    sound.playRewardCelebration();
    onTriggerConfetti();
    setCelebrationReward(m.rewardLabel);
  };

  const handleClaimWeekly = (m: WeeklyMissionWithProgress) => {
    if (!m.completed || m.claimed) return;
    onClaimWeeklyMission(m);
    sound.playRewardCelebration();
    onTriggerConfetti();
    setCelebrationReward(m.rewardLabel);
  };

  const renderDailyIcon = (metric: DailyMissionWithProgress['metric']) => {
    if (metric === 'coins') {
      return (
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 text-amber-950 flex items-center justify-center shrink-0 shadow-sm">
          <Coins className="w-5 h-5" />
        </div>
      );
    }
    if (metric === 'near_miss') {
      return (
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
          <Zap className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 text-white flex items-center justify-center shrink-0 shadow-sm">
        <ShieldCheck className="w-5 h-5" />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="missions-title"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 via-[#0F1B33] to-slate-950 p-4 sm:p-5 shadow-2xl border-2 border-amber-400/50 text-white max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Premium Header */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md border border-yellow-200/70">
              <Target className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h2
                id="missions-title"
                className="font-display font-black text-3xl uppercase text-white tracking-tight leading-none"
              >
                MISSIONS
              </h2>
              <div className="text-[11px] font-bold text-slate-300 flex items-center gap-1 mt-0.5 tabular-nums">
                <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                <span>Resets 12:00 AM · {formatMidnightCountdown(midnightMs)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400 border border-yellow-100 px-2.5 py-1 rounded-full shadow-sm">
              <SpinningCoin3D size="sm" />
              <AnimatedCoinsValue
                value={walletCoins}
                className="text-xs font-black text-amber-950"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              aria-label="Close Missions"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mission Complete Celebration Banner */}
        {celebrationReward && (
          <div className="animate-prize-zoom mb-3.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 text-white shadow-lg border border-emerald-200/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-yellow-200" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black leading-tight">
                  Mission Complete! Congratulations!
                </div>
                <div className="text-xs font-bold text-emerald-50 truncate">
                  Reward Added: {celebrationReward}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCelebrationReward(null)}
              aria-label="Dismiss celebration"
              className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        )}

        {/* SECTION 1: DAILY MISSIONS */}
        <section className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
              Daily Missions (3 Today)
            </h3>
            <span className="text-[11px] font-bold text-slate-300 tabular-nums">
              {dailyList.filter((m) => m.claimed).length}/3 Claimed
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {dailyList.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
              const progressText = m.unit
                ? `${m.hudLabel}: ${m.progress}/${m.target}${m.unit}`
                : `${m.hudLabel}: ${m.progress}/${m.target}`;

              return (
                <div
                  key={m.id}
                  className={`rounded-2xl p-3.5 border shadow-md transition-all ${
                    m.claimed
                      ? 'bg-emerald-950/55 border-emerald-500/40'
                      : m.completed
                        ? 'bg-gradient-to-br from-slate-800 via-slate-800 to-amber-950/60 border-amber-400/70'
                        : 'bg-slate-800/85 border-white/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {renderDailyIcon(m.metric)}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-white leading-snug">
                          {m.title}
                        </h4>
                        <span className="text-[11px] font-black text-amber-300 tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>

                      {/* Reward Line */}
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200/95 mt-0.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Reward: {m.rewardLabel}</span>
                        {m.rewardShield ? (
                          <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : null}
                        {m.rewardNitro ? (
                          <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        ) : null}
                      </div>

                      {/* Slim Golden Progress Bar & Numeric Counter */}
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1 tabular-nums">
                          <span>{progressText}</span>
                          {m.claimed && (
                            <span className="text-emerald-400 inline-flex items-center gap-1 font-extrabold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Claimed
                            </span>
                          )}
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-950/80 overflow-hidden border border-white/10">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              m.completed
                                ? 'bg-gradient-to-r from-emerald-400 via-green-400 to-amber-300'
                                : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Glowing Green CLAIM REWARD Button when Completed */}
                      {m.completed && !m.claimed && (
                        <button
                          type="button"
                          onClick={() => handleClaimDaily(m)}
                          className="animate-green-glow mt-3 w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 hover:brightness-110 active:translate-y-[2px] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap border border-emerald-200/70"
                        >
                          <Trophy className="w-4 h-4 text-yellow-200 shrink-0" />
                          <span>CLAIM REWARD</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: WEEKLY MISSION — BARA INAM */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
              <span>Weekly Mission — Grand Reward</span>
            </h3>
          </div>

          <div className="flex flex-col gap-2.5">
            {weeklyList.map((wm) => {
              const pct = Math.min(100, Math.round((wm.progress / Math.max(1, wm.target)) * 100));
              const isStreak = wm.id === 'streak_7';

              return (
                <div
                  key={wm.id}
                  className={`rounded-2xl p-3.5 border shadow-md transition-all ${
                    wm.claimed
                      ? 'bg-emerald-950/55 border-emerald-500/40'
                      : 'bg-gradient-to-br from-slate-800 via-amber-950/45 to-slate-900 border-amber-400/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                        isStreak
                          ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950'
                          : 'bg-gradient-to-br from-yellow-300 to-orange-500 text-amber-950'
                      }`}
                    >
                      {isStreak ? (
                        <Calendar className="w-5 h-5" />
                      ) : (
                        <Crown className="w-5 h-5" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-white leading-snug">
                          {wm.title}
                        </h4>
                        <span className="text-[11px] font-black text-amber-300 tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>

                      <div className="text-xs font-bold text-amber-300 mt-0.5 flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Grand Reward: {wm.rewardLabel}</span>
                      </div>

                      <div className="mt-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1 tabular-nums">
                          <span>
                            {wm.progressLabel}: {wm.progress}/{wm.target}
                          </span>
                          {wm.claimed && (
                            <span className="text-emerald-400 inline-flex items-center gap-1 font-extrabold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Claimed
                            </span>
                          )}
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-950/80 overflow-hidden border border-white/10">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              wm.completed
                                ? 'bg-gradient-to-r from-emerald-400 via-green-400 to-amber-300'
                                : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {wm.completed && !wm.claimed && (
                        <button
                          type="button"
                          onClick={() => handleClaimWeekly(wm)}
                          className="animate-green-glow mt-3 w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 hover:brightness-110 active:translate-y-[2px] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap border border-emerald-200/70"
                        >
                          <Crown className="w-4 h-4 text-yellow-200 shrink-0" />
                          <span>CLAIM REWARD</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
