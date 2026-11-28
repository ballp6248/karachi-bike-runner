import React, { useEffect } from 'react';
import { AlertTriangle, Crown, Gem, Sparkles, Trophy, X } from 'lucide-react';
import { TournamentSettlementOutcome, WEEKLY_KING_FRAME_ID, WEEKLY_KING_TITLE_ID } from '../game/weeklyTournament';
import { ProfileFrameId } from '../game/rank';
import { EquippedTitleId } from '../game/achievements';
import { sound } from '../game/sound';

interface TournamentResultModalProps {
  outcome: TournamentSettlementOutcome;
  onEquipWeeklyKing?: (frameId: ProfileFrameId, titleId: EquippedTitleId) => void;
  onClose: () => void;
  onTriggerConfetti?: () => void;
}

export const TournamentResultModal: React.FC<TournamentResultModalProps> = ({
  outcome,
  onEquipWeeklyKing,
  onClose,
  onTriggerConfetti,
}) => {
  const won = outcome.targetCompleted && outcome.tier !== null;

  useEffect(() => {
    if (won) {
      sound.playMissionComplete();
      onTriggerConfetti?.();
    }
  }, [won, onTriggerConfetti]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tournament-result-title"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
    >
      <div
        className={`w-full max-w-md rounded-3xl p-6 text-center text-white border-2 shadow-2xl relative overflow-hidden ${
          won
            ? 'bg-gradient-to-b from-[#1E1638] via-[#111827] to-[#070B14] border-yellow-400 shadow-[0_0_50px_rgba(250,204,21,0.35)]'
            : 'bg-gradient-to-b from-[#1F1420] via-[#111827] to-[#070B14] border-rose-400/75 shadow-[0_0_40px_rgba(244,63,94,0.28)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onClose();
          }}
          aria-label="Close Tournament Result"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Emblem */}
        <div
          className={`w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center border-2 ${
            won
              ? 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 border-yellow-100 shadow-[0_0_24px_rgba(250,204,21,0.75)]'
              : 'bg-rose-950/80 border-rose-400/70'
          }`}
        >
          {won ? (
            outcome.rank === 1 ? (
              <Crown className="w-9 h-9 text-amber-950 fill-amber-950/20" />
            ) : (
              <Trophy className="w-9 h-9 text-amber-950" />
            )
          ) : (
            <AlertTriangle className="w-8 h-8 text-rose-300" />
          )}
        </div>

        <div
          className={`text-[11px] font-black uppercase tracking-[0.2em] ${
            won ? 'text-yellow-300' : 'text-rose-300'
          }`}
        >
          Weekly Tournament · {outcome.weekId}
        </div>

        <h2
          id="tournament-result-title"
          className={`mt-1 font-display font-black text-2xl sm:text-3xl uppercase tracking-tight ${
            won ? 'text-amber-300' : 'text-rose-200'
          }`}
        >
          {outcome.headline}
        </h2>

        {/* Exact Required Announcement Message */}
        <p className="mt-2.5 text-sm sm:text-base font-extrabold text-white leading-snug">
          {outcome.message}
        </p>

        {/* Score vs Target Breakdown */}
        <div className="mt-4 rounded-2xl bg-slate-950/80 border border-white/10 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-400">Final Position</span>
            <span className="font-black text-yellow-300">Rank #{outcome.rank}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-400">Your Score</span>
            <span className="font-black text-white tabular-nums">
              {outcome.score.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-400">Required Target</span>
            <span
              className={`font-black tabular-nums ${
                won ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {outcome.targetScore.toLocaleString()} {won ? '✓ Completed' : '✗ Not Completed'}
            </span>
          </div>
        </div>

        {/* Reward Summary Box */}
        {won && (
          <div className="mt-3 rounded-2xl bg-gradient-to-r from-emerald-950/75 via-amber-950/55 to-emerald-950/75 border border-yellow-400/50 p-3 space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Automatically Added To Your Account</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-black text-yellow-200">
              {outcome.diamondsAwarded > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-950/80 border border-cyan-400/50 text-cyan-200">
                  <Gem className="w-3.5 h-3.5 text-cyan-300" />+
                  {outcome.diamondsAwarded.toLocaleString()} Diamonds
                </span>
              )}
              {outcome.coinsAwarded > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-950/80 border border-amber-400/50 text-amber-200">
                  🪙 +{outcome.coinsAwarded.toLocaleString()} Coins
                </span>
              )}
              {outcome.grantedWeeklyKingFrame && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-yellow-500/20 border border-yellow-300 text-yellow-200">
                  👑 Weekly King Frame &amp; Title
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col gap-2">
          {won && outcome.grantedWeeklyKingFrame && onEquipWeeklyKing && (
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onEquipWeeklyKing(WEEKLY_KING_FRAME_ID, WEEKLY_KING_TITLE_ID);
                onClose();
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-300 hover:brightness-110 text-amber-950 font-display font-black text-base uppercase tracking-wider shadow-[0_4px_0_#92400E] cursor-pointer transition-all active:translate-y-[2px]"
            >
              👑 Equip Weekly King Frame &amp; Title
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black text-base uppercase tracking-wider shadow-[0_4px_0_#14532D] cursor-pointer transition-all active:translate-y-[2px]"
          >
            {won ? 'Awesome!' : 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
};
