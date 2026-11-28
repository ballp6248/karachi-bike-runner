import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Coins,
  Crown,
  Gem,
  Gift,
  Lock,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  CONQUEROR_MIN_SCORE,
  RANK_TIERS,
  RankId,
  RankTierSpec,
  getConquerorSlotStatusMessage,
  getCurrentConquerorSeasonInfo,
  getProfileFrameSpec,
  getRankProgress,
  getRankSpecById,
} from '../game/rank';
import { ConquerorSlotRecord } from '../game/conquerorSeason';
import { sound } from '../game/sound';
import { RankBadge } from './RankBadge';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { CoinRainOverlay } from './CoinEffects';

interface RankUpModalProps {
  rankId: RankId;
  conquerorSlotNumber?: number;
  conquerorSeasonLabel?: string;
  conquerorSlotsFull?: boolean;
  onClaimReward: (tier: RankTierSpec) => void;
  onTriggerConfetti: () => void;
}

/**
 * Rank-Up Celebration Modal shown when a player crosses a new Rank Score threshold.
 * For Conqueror (150,000 Score), Top 3 players receive Golden Frame + "Season X Conqueror" Title,
 * while 4th+ players receive CONQUEROR Rank + 1,000 Diamonds without Frame/Title.
 */
export const RankUpModal: React.FC<RankUpModalProps> = ({
  rankId,
  conquerorSlotNumber = 0,
  conquerorSeasonLabel = '',
  conquerorSlotsFull = false,
  onClaimReward,
  onTriggerConfetti,
}) => {
  const tier = getRankSpecById(rankId);
  const isConqueror = tier.id === 'conqueror';
  const wonConquerorTop3 = isConqueror && conquerorSlotNumber > 0;
  const frameSpec =
    tier.rewardFrameId && (!isConqueror || wonConquerorTop3)
      ? getProfileFrameSpec(tier.rewardFrameId)
      : null;
  const [coinRainKey, setCoinRainKey] = useState(1);

  useEffect(() => {
    sound.playRewardCelebration();
    onTriggerConfetti();
  }, [rankId, onTriggerConfetti]);

  const handleClose = () => {
    sound.playTap();
    setCoinRainKey((k) => k + 1);
    onClaimReward(tier);
  };

  return (
    <>
      <CoinRainOverlay triggerKey={coinRainKey} />

      <div
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rank-up-title"
      >
        <div
          className={`animate-prize-zoom relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white p-5 sm:p-6 border-2 ${tier.borderColor} shadow-[0_0_50px_rgba(250,204,21,0.45)] text-center overflow-hidden`}
        >
          <div
            className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full pointer-events-none opacity-45"
            style={{
              background: `radial-gradient(circle, ${tier.glowRgba} 0%, rgba(0,0,0,0) 70%)`,
            }}
            aria-hidden="true"
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>{wonConquerorTop3 ? `TOP 3 CONQUEROR (#${conquerorSlotNumber})` : 'RANK UP!'}</span>
              <Sparkles className="w-4 h-4" />
            </div>

            <div className="my-3 flex items-center justify-center gap-4">
              <RankBadge rankId={tier.id} size="lg" />
              {frameSpec && tier.rewardFrameId && (
                <ProfileFrameAvatar
                  frameId={tier.rewardFrameId}
                  conquerorSeasonLabel={conquerorSeasonLabel || getCurrentConquerorSeasonInfo().conquerorTitleLabel}
                  name={tier.shortName.slice(0, 1)}
                  size="lg"
                />
              )}
            </div>

            <h2
              id="rank-up-title"
              className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight leading-tight text-balance text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
            >
              {wonConquerorTop3 ? (
                <>
                  CONGRATULATIONS! You Reached{' '}
                  <span className="text-yellow-300">TOP 3 CONQUEROR</span>!
                </>
              ) : (
                <>
                  CONGRATULATIONS! You Reached{' '}
                  <span className={tier.accentText}>{tier.name}</span>!
                </>
              )}
            </h2>

            <p className="text-xs sm:text-sm font-bold text-slate-300 mt-1">
              {tier.minScore.toLocaleString()} Score Complete
            </p>

            {/* Automatic Rank Gift + Frame Box */}
            <div className="mt-4 rounded-2xl bg-slate-900/90 border border-amber-400/50 p-3.5">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
                <Gift className="w-4 h-4" />
                <span>AUTOMATIC REWARD RECEIVED ✓</span>
              </div>
              <div className="mt-1.5 text-sm sm:text-base font-black text-white flex items-center justify-center gap-2">
                {tier.rewardDiamonds > 0 ? (
                  <Gem className="w-5 h-5 text-cyan-300 shrink-0" />
                ) : tier.rewardBikeId === 'valkyrie' ? (
                  <Crown className="w-5 h-5 text-amber-300 fill-amber-400 shrink-0" />
                ) : (
                  <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                )}
                <span>
                  {isConqueror
                    ? wonConquerorTop3
                      ? `1,000 Diamonds + ${conquerorSeasonLabel || 'Season 1 Conqueror'} Golden Frame`
                      : '1,000 Diamonds + CONQUEROR Rank'
                    : tier.rewardSummary}
                </span>
              </div>

              {isConqueror && !wonConquerorTop3 && (
                <div className="mt-2 rounded-xl bg-rose-950/70 border border-rose-400/40 px-2.5 py-2 text-[11px] font-black text-rose-200">
                  {conquerorSlotsFull
                    ? 'Top 3 Slots Full - Only Rank Will Be Given Now, No Frame'
                    : 'Firebase login is required to claim a Top 3 Conqueror slot.'}
                </div>
              )}

              {frameSpec && (
                <p className="mt-1.5 text-[11px] font-bold text-amber-200/90">
                  {wonConquerorTop3
                    ? `Permanent "${conquerorSeasonLabel || 'Season 1 Conqueror'}" Golden Frame will stay with you forever!`
                    : `Go to Profile to equip your ${frameSpec.name}!`}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-5 w-full min-h-[50px] px-5 rounded-2xl bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-amber-950 border-2 border-yellow-100 shadow-[0_4px_0_#B45309,0_0_24px_rgba(250,204,21,0.5)] font-black text-base uppercase tracking-wide cursor-pointer active:translate-y-[2px] transition-all"
            >
              AWESOME!
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

interface RankRoadmapModalProps {
  totalScore: number;
  claimedRankIds: RankId[];
  conquerorSlots: ConquerorSlotRecord[];
  conquerorSeasonScore: number;
  conquerorSlotNumber: number;
  conquerorSeasonTitles: string[];
  currentUserUid?: string | null;
  playerName?: string;
  playerPhotoUrl?: string;
  onClose: () => void;
}

/**
 * Interactive 7-Tier Karachi Rank & Conqueror Top-3 Season Page.
 * Shows live 30-day Season Top 3 Conqueror Slots (150,000 Score), NO Daily Limit, NO Minus Score.
 */
export const RankRoadmapModal: React.FC<RankRoadmapModalProps> = ({
  totalScore,
  claimedRankIds,
  conquerorSlots,
  conquerorSeasonScore,
  conquerorSlotNumber,
  conquerorSeasonTitles,
  currentUserUid = null,
  playerName = 'R',
  playerPhotoUrl,
  onClose,
}) => {
  const progress = getRankProgress(totalScore);
  const season = getCurrentConquerorSeasonInfo();
  const slotStatus = getConquerorSlotStatusMessage(conquerorSlots.length);
  const myLiveSlot = currentUserUid
    ? conquerorSlots.find((s) => s.uid === currentUserUid) ?? null
    : null;
  const effectiveMySlotNum = myLiveSlot?.slotNumber ?? conquerorSlotNumber;
  const hasAnyPermanentConquerorFrame =
    conquerorSeasonTitles.length > 0 || effectiveMySlotNum > 0;
  const seasonProgressPct = Math.max(
    0,
    Math.min(100, Math.round((conquerorSeasonScore / CONQUEROR_MIN_SCORE) * 100))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-roadmap-title"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-2 border-amber-400/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 px-4 py-3 text-slate-950 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 stroke-[2.6]" />
            <div>
              <h2
                id="rank-roadmap-title"
                className="font-display font-black text-2xl uppercase tracking-tight leading-none"
              >
                KARACHI RANK & CONQUEROR
              </h2>
              <p className="text-[11px] font-extrabold text-amber-950/85">
                Total Score: {totalScore.toLocaleString()} · No Daily Limit · No Minus Score
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            aria-label="Close Rank Roadmap"
            className="w-9 h-9 rounded-full bg-slate-950/20 hover:bg-slate-950/30 flex items-center justify-center text-slate-950 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Rank Summary */}
        <div className="shrink-0 px-4 pt-3 pb-2.5 bg-slate-900/70 border-b border-white/10">
          <div className="flex items-center gap-3">
            <RankBadge rankId={progress.current.id} size="md" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-display font-black text-xl uppercase leading-none ${
                    progress.hasReachedBronze ? progress.current.accentText : 'text-slate-200'
                  }`}
                >
                  {effectiveMySlotNum > 0
                    ? 'TOP 3 CONQUEROR'
                    : progress.displayName}
                </span>
                {effectiveMySlotNum > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9.5px] font-black uppercase">
                    #{effectiveMySlotNum} · {season.conquerorTitleLabel}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-bold text-slate-200 mt-1">
                {progress.isMaxRank
                  ? effectiveMySlotNum > 0
                    ? `TOP 3 CONQUEROR (#${effectiveMySlotNum}) - ${totalScore.toLocaleString()} Score`
                    : `CONQUEROR Rank - ${totalScore.toLocaleString()} Score`
                  : `${progress.displayName} - ${totalScore.toLocaleString()}/${progress.next!.minScore.toLocaleString()} - ${progress.remainingToNext.toLocaleString()} Score Remaining To Reach ${progress.next!.name}`}
              </p>
              <div className="mt-1.5 w-full h-2.5 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${progress.current.barGradient}`}
                  style={{ width: `${progress.progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* CONQUEROR TOP-3 ONLY SEASON PANEL */}
          <div className="rounded-2xl bg-gradient-to-b from-amber-950/65 via-slate-900/95 to-slate-950 border-2 border-yellow-300/80 p-3.5 shadow-[0_0_24px_rgba(250,204,21,0.22)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-yellow-300 fill-amber-400 shrink-0" />
                <span className="font-display font-black text-lg uppercase text-yellow-200 leading-none">
                  CONQUEROR · TOP 3 ONLY
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/50 text-[10px] font-black text-amber-200 shrink-0">
                <Calendar className="w-3 h-3" />
                <span>
                  {season.label.toUpperCase()} · {season.daysRemaining} DAYS LEFT
                </span>
              </span>
            </div>

            {/* EXACT REQUIRED LIVE SLOT STATUS BANNER */}
            <div
              className={`rounded-xl px-3 py-2 border text-[11.5px] font-black leading-snug flex items-start gap-2 ${
                slotStatus.isFull
                  ? 'bg-rose-950/80 border-rose-400/70 text-rose-200'
                  : 'bg-amber-400/15 border-amber-300/60 text-amber-100'
              }`}
            >
              {slotStatus.isFull ? (
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
              )}
              <span>{slotStatus.text}</span>
            </div>

            {/* Live 3 Top Conqueror Slots */}
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((slotNum) => {
                const holder = conquerorSlots.find((s) => s.slotNumber === slotNum);
                const isMe = Boolean(currentUserUid && holder?.uid === currentUserUid);
                return (
                  <div
                    key={slotNum}
                    className={`rounded-xl p-2 border text-center flex flex-col items-center justify-center min-h-[76px] ${
                      holder
                        ? isMe
                          ? 'bg-emerald-950/75 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                          : 'bg-amber-950/55 border-yellow-300/70'
                        : 'bg-slate-950/80 border-dashed border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[9.5px] font-black uppercase text-yellow-300">
                      <Crown className="w-3 h-3 fill-amber-400" />
                      <span>SLOT #{slotNum}</span>
                    </div>
                    {holder ? (
                      <>
                        <div className="mt-1 text-[11px] font-black text-white truncate max-w-full">
                          {holder.name} {holder.flag}
                        </div>
                        <div className="mt-0.5 px-1.5 py-0.5 rounded bg-yellow-400/20 text-[8.5px] font-black text-yellow-200 uppercase">
                          TOP 3 CONQUEROR
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="mt-1 text-[10px] font-black text-emerald-300">
                          OPEN SLOT
                        </div>
                        <div className="text-[8.5px] font-bold text-slate-400">
                          150,000 Score
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Season Conqueror Progress Bar */}
            <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
              <div className="flex items-center justify-between text-[10.5px] font-black">
                <span className="text-amber-200">{season.label} Conqueror Race</span>
                <span className="text-white tabular-nums">
                  {conquerorSeasonScore.toLocaleString()} / {CONQUEROR_MIN_SCORE.toLocaleString()}
                </span>
              </div>
              <div className="mt-1.5 w-full h-2 rounded-full bg-slate-900 border border-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-yellow-200 via-amber-400 to-orange-500"
                  style={{ width: `${seasonProgressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] font-semibold text-slate-300 leading-snug">
                Season resets every 30 days and Top 3 slots open again. Previous Top 3 winners keep
                their Golden Frame forever (&ldquo;{season.conquerorTitleLabel}&rdquo;).
              </p>
              {conquerorSeasonTitles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {conquerorSeasonTitles.map((title) => (
                    <span
                      key={title}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-500/25 to-yellow-400/25 border border-yellow-300/70 text-[9.5px] font-black text-yellow-200"
                    >
                      <Crown className="w-3 h-3 fill-yellow-300" />
                      <span>{title}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* All 7 Ranks — Gift + Profile Frame Preview */}
          <div className="space-y-2.5">
            {RANK_TIERS.map((tier, idx) => {
              const reached = totalScore >= tier.minScore;
              const isCurrent = progress.currentIndex === idx;
              const rewarded = claimedRankIds.includes(tier.id);
              const isConquerorTier = tier.id === 'conqueror';
              const frameSpec = tier.rewardFrameId
                ? getProfileFrameSpec(tier.rewardFrameId)
                : null;
              const frameUnlocked = isConquerorTier ? hasAnyPermanentConquerorFrame : reached;

              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl p-3 border transition-all ${
                    isCurrent
                      ? `bg-slate-800/95 ${tier.borderColor} shadow-[0_0_18px_rgba(250,204,21,0.22)]`
                      : reached
                        ? 'bg-slate-800/65 border-emerald-400/45'
                        : 'bg-slate-900/70 border-white/10 opacity-90'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <RankBadge rankId={tier.id} size="sm" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display font-black text-lg uppercase leading-none ${tier.accentText}`}
                        >
                          {tier.name}
                        </span>
                        <span className="text-[11px] font-black text-slate-200 tabular-nums shrink-0">
                          {tier.minScore.toLocaleString()} Score
                        </span>
                      </div>

                      {/* Gift Row */}
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-amber-300 leading-snug">
                          🎁 {tier.rewardSummary}
                        </span>
                        {isCurrent ? (
                          <span className="text-emerald-400 font-black uppercase text-[10px] shrink-0">
                            CURRENT
                          </span>
                        ) : reached && rewarded ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-400 text-[10px] font-black shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                            CLAIMED
                          </span>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Visual Profile Frame Preview for Platinum, Diamond, Crown, Conqueror */}
                  {tier.rewardFrameId && frameSpec && (
                    <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProfileFrameAvatar
                          photoUrl={playerPhotoUrl}
                          name={playerName}
                          frameId={tier.rewardFrameId}
                          conquerorSeasonLabel={
                            conquerorSeasonTitles[conquerorSeasonTitles.length - 1] ||
                            season.conquerorTitleLabel
                          }
                          size="xs"
                        />
                        <div className="min-w-0 text-left">
                          <div className="text-[11px] font-black text-white leading-tight truncate">
                            {isConquerorTier
                              ? `${frameSpec.name} (${season.conquerorTitleLabel})`
                              : frameSpec.name}
                          </div>
                          <div className="text-[10px] font-bold text-slate-300 truncate">
                            {isConquerorTier
                              ? slotStatus.isFull && !frameUnlocked
                                ? 'Top 3 Slots Full · Only Rank Given Now, No Frame'
                                : `Top 3 Only (${slotStatus.used}/3 Full · ${slotStatus.remaining} Remaining)`
                              : frameSpec.tierLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded-lg shrink-0 ${
                          frameUnlocked
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : isConquerorTier && slotStatus.isFull
                              ? 'bg-rose-950/90 text-rose-300 border border-rose-500/50'
                              : 'bg-slate-950/80 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {frameUnlocked
                          ? 'UNLOCKED'
                          : isConquerorTier
                            ? slotStatus.isFull
                              ? '3/3 FULL'
                              : 'TOP 3 ONLY'
                            : 'PROFILE FRAME'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
