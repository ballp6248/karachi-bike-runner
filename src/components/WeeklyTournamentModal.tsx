import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crown,
  Gem,
  LogIn,
  Medal,
  RefreshCw,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { PlayerProfileState } from '../game/cloudSave';
import {
  TOURNAMENT_TIERS,
  TournamentWeekInfo,
  WeeklyTournamentEntry,
  getCurrentTournamentWeekInfo,
  getTargetScoreForRank,
  getTournamentTierForRank,
} from '../game/weeklyTournament';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { TitleBadge } from './TitleBadge';
import { sound } from '../game/sound';

interface WeeklyTournamentModalProps {
  profile: PlayerProfileState;
  lastWeekWinnerName: string | null;
  onOpenLogin: () => void;
  onClose: () => void;
  entries: WeeklyTournamentEntry[];
  loading: boolean;
  errorMsg: string | null;
  onWeekChanged?: (weekId: string) => void;
}

export const WeeklyTournamentModal: React.FC<WeeklyTournamentModalProps> = ({
  profile,
  lastWeekWinnerName,
  onOpenLogin,
  onClose,
  entries,
  loading,
  errorMsg,
  onWeekChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'rewards'>('leaderboard');
  const [weekInfo, setWeekInfo] = useState<TournamentWeekInfo>(() =>
    getCurrentTournamentWeekInfo()
  );

  // Live 1-second countdown timer
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getCurrentTournamentWeekInfo();
      setWeekInfo((prev) => {
        if (prev.weekId !== next.weekId) {
          onWeekChanged?.(next.weekId);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [onWeekChanged]);

  const currentUid = profile.mode === 'firebase' ? profile.uid : null;
  const myIndex = currentUid ? entries.findIndex((e) => e.uid === currentUid) : -1;
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const myEntry = myIndex >= 0 ? entries[myIndex] : null;
  const myScore = myEntry ? myEntry.score : 0;
  const myTier = myRank ? getTournamentTierForRank(myRank) : null;
  const myTarget = getTargetScoreForRank(myRank);
  const myTargetMet = myRank !== null && myTier !== null && myScore >= myTarget;
  const progressPct = Math.min(100, Math.round((myScore / Math.max(1, myTarget)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-tournament-title"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
    >
      <div
        className="w-full max-w-xl max-h-[93dvh] rounded-3xl bg-gradient-to-b from-[#131126] via-[#0B1224] to-[#060913] border-2 border-amber-400/80 shadow-[0_0_50px_rgba(250,204,21,0.28)] text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div className="shrink-0 px-4 py-3.5 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-orange-500/20 border-b border-amber-400/35">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[9.5px] font-black uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
                <span className="text-[10px] font-extrabold text-amber-200/90 uppercase tracking-wider">
                  Mon 12:00 AM - Sun 12:00 AM
                </span>
              </div>

              <h2
                id="weekly-tournament-title"
                className="mt-1 font-display font-black text-xl sm:text-2xl uppercase tracking-wide text-amber-300 leading-tight flex items-center gap-2"
              >
                <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-300 shrink-0 drop-shadow-[0_0_8px_rgba(250,204,21,0.85)]" />
                <span className="truncate">Weekly Tournament</span>
              </h2>

              {/* Live Countdown Banner */}
              <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-amber-400/45 text-xs font-black text-yellow-200">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Weekly Tournament - Ends in: {weekInfo.countdownLabel}
                </span>
                <span className="hidden sm:inline text-[10px] font-bold text-slate-400 tabular-nums">
                  ({weekInfo.detailedCountdownLabel})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              aria-label="Close Weekly Tournament"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Last Week Winner Strip + Auto Score Note */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-400/40 text-amber-200 font-bold">
              <Crown className="w-3.5 h-3.5 text-yellow-300 fill-yellow-400/50 shrink-0" />
              <span>
                Last Week Winner:{' '}
                <strong className="text-yellow-200">
                  {lastWeekWinnerName || 'No Winner Yet'}
                </strong>
              </span>
            </div>
            <span className="text-[10.5px] font-bold text-slate-300">
              Normal Race &amp; Endless Mode scores count automatically
            </span>
          </div>

          {/* Tab Switcher: Leaderboard | Rewards & Targets */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 bg-slate-950/75 p-1 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setActiveTab('leaderboard');
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                activeTab === 'leaderboard'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Leaderboard ({entries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setActiveTab('rewards');
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                activeTab === 'rewards'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Rewards &amp; Targets</span>
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {profile.mode !== 'firebase' && (
            <div className="rounded-2xl bg-sky-950/60 border border-sky-400/50 p-3 flex items-center justify-between gap-2.5">
              <div className="text-xs font-bold text-sky-100 leading-snug">
                Sign in with Google or Facebook to enter the Weekly Tournament and win automatic Diamonds &amp; Coins!
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onClose();
                  onOpenLogin();
                }}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            </div>
          )}

          {activeTab === 'rewards' ? (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-rose-950/45 border border-rose-400/45 p-3 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <div className="text-xs font-bold text-rose-100 leading-relaxed">
                  <span className="text-rose-300 font-black uppercase">Important Rule:</span>{' '}
                  Reaching a top position is NOT enough — you must also reach that position&apos;s{' '}
                  <span className="text-yellow-300 font-black">Score Target</span>. If your Target
                  is not completed by Sunday 12:00 AM, no reward will be given.
                </div>
              </div>

              {TOURNAMENT_TIERS.map((tier) => {
                const isFirst = tier.minRank === 1;
                const isSilver = tier.minRank === 2 || tier.minRank === 3;
                const reachedByMe = myScore >= tier.targetScore;
                return (
                  <div
                    key={tier.id}
                    className={`rounded-2xl p-3 border ${
                      isFirst
                        ? 'bg-gradient-to-r from-amber-950/85 via-yellow-900/35 to-amber-950/85 border-yellow-400/80 shadow-[0_0_20px_rgba(250,204,21,0.2)]'
                        : isSilver
                          ? 'bg-gradient-to-r from-slate-800/90 via-slate-900/90 to-slate-800/90 border-slate-300/60'
                          : 'bg-slate-900/80 border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isFirst ? (
                          <Crown className="w-5 h-5 text-yellow-300 fill-amber-400 shrink-0" />
                        ) : isSilver ? (
                          <Medal className="w-5 h-5 text-slate-200 shrink-0" />
                        ) : (
                          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span
                          className={`font-display font-black text-base uppercase tracking-wide ${
                            isFirst
                              ? 'text-yellow-300'
                              : isSilver
                                ? 'text-slate-100'
                                : 'text-white'
                          }`}
                        >
                          {tier.positionLabel}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                          reachedByMe
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                            : 'bg-slate-950/80 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        Target: {tier.targetScore.toLocaleString()} Score
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="font-black text-emerald-300 flex items-center gap-1.5">
                        {tier.diamonds > 0 && <Gem className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                        <span>Reward: {tier.rewardLabel}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              {/* Mandatory Target Rule Reminder */}
              <div className="rounded-xl bg-slate-900/85 border border-amber-400/30 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-amber-200">
                  🎯 Target Required For Reward · Resets Every Monday 12:00 AM
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setActiveTab('rewards');
                  }}
                  className="text-yellow-300 hover:text-yellow-200 font-black underline shrink-0 cursor-pointer"
                >
                  View Prizes
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-950/70 border border-rose-400/50 p-3 text-xs font-bold text-rose-200 text-center">
                  {errorMsg}
                </div>
              )}

              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <span className="text-xs font-bold">Loading live tournament standings...</span>
                </div>
              ) : entries.length === 0 ? (
                <div className="py-10 px-4 rounded-2xl bg-slate-900/70 border border-white/10 text-center space-y-2">
                  <Trophy className="w-10 h-10 text-amber-400/70 mx-auto" />
                  <div className="font-display font-black text-lg text-amber-200 uppercase">
                    New Week Started!
                  </div>
                  <p className="text-xs font-semibold text-slate-400 max-w-sm mx-auto">
                    No players have scored yet this week. Play a Normal Race or Endless Mode right
                    now to claim 1st Place!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {entries.map((entry, idx) => {
                    const rankNum = idx + 1;
                    const tier = getTournamentTierForRank(rankNum);
                    const targetScore = tier ? tier.targetScore : 5000;
                    const targetMet = tier !== null && entry.score >= targetScore;
                    const isMe = Boolean(currentUid && entry.uid === currentUid);
                    const isFirst = rankNum === 1;
                    const isSilver = rankNum === 2 || rankNum === 3;

                    const rowClasses = isFirst
                      ? 'bg-gradient-to-r from-amber-950/90 via-yellow-900/45 to-amber-950/90 border-2 border-yellow-400 shadow-[0_0_24px_rgba(250,204,21,0.3)]'
                      : isSilver
                        ? 'bg-gradient-to-r from-slate-800/95 via-slate-700/55 to-slate-800/95 border-2 border-slate-300/75 shadow-[0_0_14px_rgba(203,213,225,0.2)]'
                        : isMe
                          ? 'bg-emerald-950/55 border border-emerald-400/70'
                          : 'bg-slate-900/80 border border-white/10';

                    return (
                      <div
                        key={entry.entryId}
                        className={`rounded-2xl p-2.5 sm:p-3 transition-all ${rowClasses}`}
                      >
                        <div className="flex items-center gap-2.5">
                          {/* Rank Number / Crown / Silver Badge */}
                          <div className="w-9 shrink-0 flex flex-col items-center justify-center">
                            {isFirst ? (
                              <>
                                <Crown className="w-5 h-5 text-yellow-300 fill-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]" />
                                <span className="font-display font-black text-sm text-yellow-300 leading-none">
                                  #1
                                </span>
                              </>
                            ) : isSilver ? (
                              <>
                                <Medal className="w-4 h-4 text-slate-200" />
                                <span className="font-display font-black text-sm text-slate-100 leading-none mt-0.5">
                                  #{rankNum}
                                </span>
                              </>
                            ) : (
                              <span className="font-display font-black text-sm text-slate-300 tabular-nums">
                                #{rankNum}
                              </span>
                            )}
                          </div>

                          {/* Avatar — 1st place gets Golden Weekly King Frame highlight */}
                          <ProfileFrameAvatar
                            photoUrl={entry.photoUrl}
                            name={entry.name}
                            frameId={isFirst ? 'weekly-king' : entry.equippedFrame}
                            size="xs"
                          />

                          {/* Name, Flag, Title, Target Status */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-sm shrink-0">{entry.flag}</span>
                              <span
                                className={`font-black text-xs sm:text-sm truncate ${
                                  isFirst
                                    ? 'text-yellow-200'
                                    : isSilver
                                      ? 'text-slate-100'
                                      : 'text-white'
                                }`}
                              >
                                {entry.name}
                              </span>
                              {isMe && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 text-[9px] font-black uppercase shrink-0">
                                  YOU
                                </span>
                              )}
                            </div>

                            {entry.equippedTitleId && (
                              <TitleBadge
                                titleId={entry.equippedTitleId}
                                variant="leaderboard"
                                className="mt-0.5"
                              />
                            )}

                            {/* Target & Eligibility Status */}
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold text-slate-300">
                                Target: {targetScore.toLocaleString()}
                              </span>
                              {rankNum <= 50 ? (
                                targetMet ? (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[9px] font-black">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    Target Completed
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[9px] font-black">
                                    <AlertCircle className="w-2.5 h-2.5" />
                                    Target Not Completed
                                  </span>
                                )
                              ) : (
                                <span className="text-[9.5px] font-bold text-slate-400">
                                  Top 50 Only
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Score & Tier Prize Preview */}
                          <div className="text-right shrink-0">
                            <div
                              className={`font-display font-black text-base sm:text-lg tabular-nums leading-none ${
                                isFirst
                                  ? 'text-yellow-300'
                                  : isSilver
                                    ? 'text-slate-100'
                                    : 'text-amber-300'
                              }`}
                            >
                              {entry.score.toLocaleString()}
                            </div>
                            <div className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                              Score
                            </div>
                            {tier && (
                              <div className="text-[9px] font-black text-cyan-300 mt-0.5 max-w-[115px] truncate">
                                {tier.shortRewardLabel}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* STICKY BOTTOM PLAYER RANK & TARGET PROGRESS BAR */}
        <div className="shrink-0 px-4 py-3 bg-slate-950/95 border-t border-amber-400/45 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="text-xs sm:text-sm font-black text-white">
              {myRank !== null ? (
                <span>
                  Your Rank{' '}
                  <span className="text-yellow-300">#{myRank}</span> - Your Score{' '}
                  <span className="text-emerald-300 tabular-nums">
                    {myScore.toLocaleString()}
                  </span>{' '}
                  / Target{' '}
                  <span className="text-amber-300 tabular-nums">
                    {myTarget.toLocaleString()}
                  </span>
                </span>
              ) : (
                <span>
                  Your Rank <span className="text-slate-400">Unranked</span> - Your Score{' '}
                  <span className="text-emerald-300 tabular-nums">0</span> / Target{' '}
                  <span className="text-amber-300 tabular-nums">5,000</span>
                </span>
              )}
            </div>

            {myRank !== null && myRank <= 50 ? (
              myTargetMet ? (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[10px] font-black">
                  Reward Eligible ✓
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-400/60 text-rose-300 text-[10px] font-black">
                  Target Not Completed
                </span>
              )
            ) : (
              <span className="text-[10px] font-bold text-slate-400">
                Play a race to enter
              </span>
            )}
          </div>

          {/* Target Progress Bar */}
          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-3 rounded-full bg-slate-900 border border-amber-400/35 p-0.5 overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly Tournament target progress"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  myTargetMet
                    ? 'bg-gradient-to-r from-emerald-500 via-green-400 to-lime-300 shadow-[0_0_12px_rgba(74,222,128,0.8)]'
                    : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-400 shadow-[0_0_10px_rgba(250,204,21,0.6)]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-black text-amber-200 tabular-nums shrink-0">
              {progressPct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
