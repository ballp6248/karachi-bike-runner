import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Gift,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DAILY_REWARDS,
  DailyRewardSpec,
  RewardsState,
  getDailyRewardStatus,
} from '../game/rewards';
import { drawRearBikeAndRider } from '../game/drawKarachi';
import { sound } from '../game/sound';
import {
  AnimatedCoinsValue,
  CoinRainOverlay,
  SpinningCoin3D,
} from './CoinEffects';

interface DailyRewardModalProps {
  rewards: RewardsState;
  onClaimDaily: (spec: DailyRewardSpec, todayKey: string) => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

/**
 * Renders the real Golden Super Bike (1000cc) illustration on a mini showcase canvas for Day 7!
 */
const GoldenBikePreview: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 78;
    const h = 68;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Golden spotlight halo behind the Super Bike
    const glow = ctx.createRadialGradient(w / 2, h * 0.56, 4, w / 2, h * 0.56, 36);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    glow.addColorStop(0.65, 'rgba(245, 158, 11, 0.45)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    drawRearBikeAndRider(
      ctx,
      w / 2,
      h - 10,
      0.56,
      {
        jumpHeight: 0,
        leanAngle: 0.04,
        duckAmount: 0,
        wheelSpin: 0,
        engineTime: 0.3,
        pitchLift: 0,
      },
      'golden-bike',
      false
    );
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={78}
      height={68}
      className="w-[74px] h-[64px] rounded-xl bg-gradient-to-b from-amber-200/80 to-amber-500/35 border-2 border-amber-400 shrink-0 block"
      aria-label="Golden Super Bike preview"
    />
  );
};

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  rewards,
  onClaimDaily,
  onTriggerConfetti,
  onClose,
}) => {
  const status = getDailyRewardStatus(rewards);
  const [justClaimedText, setJustClaimedText] = useState<string | null>(null);
  const [coinRainKey, setCoinRainKey] = useState(0);

  const todaySpec = DAILY_REWARDS[status.activeDay - 1] ?? DAILY_REWARDS[0];

  const handleClaim = () => {
    if (!status.canClaimToday) return;
    onClaimDaily(todaySpec, status.todayKey);
    sound.playRewardCelebration();
    onTriggerConfetti();
    setCoinRainKey((k) => k + 1);
    setJustClaimedText(todaySpec.fullLabel);
  };

  return (
    <>
      {/* Full-Screen Golden Coin Rain on CLAIM */}
      <CoinRainOverlay triggerKey={coinRainKey} />

      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-xs"
        onClick={() => {
          sound.playTap();
          onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="daily-reward-title"
      >
        <div
          className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-amber-50 via-white to-amber-50/80 p-4 sm:p-5 shadow-2xl border-2 border-amber-400 text-slate-900 max-h-[94dvh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header with Bouncing Gift Icon + Live Animated Wallet + Close */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-600 via-red-500 to-amber-500 text-white border-2 border-yellow-200 flex items-center justify-center shadow-sm shrink-0">
                <Gift className="w-5 h-5 text-yellow-100 animate-gift-bounce" />
              </div>
              <div className="min-w-0">
                <h2
                  id="daily-reward-title"
                  className="font-display font-black text-3xl uppercase text-rose-600 leading-none tracking-tight"
                >
                  Daily Reward!
                </h2>
                <div className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300">
                  <SpinningCoin3D size="sm" />
                  <AnimatedCoinsValue
                    value={rewards.walletCoins}
                    className="text-xs font-black text-amber-950"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              aria-label="Close Daily Reward"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {status.streakMissed && status.canClaimToday && (
            <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-[11px] font-bold text-amber-900 text-center">
              You missed a day — Streak restarted from Day 1!
            </div>
          )}

          {justClaimedText && (
            <div className="animate-prize-zoom mb-2.5 px-3 py-2 rounded-2xl bg-gradient-to-r from-emerald-100 via-yellow-50 to-emerald-100 border-2 border-emerald-400 text-center shadow-sm">
              <div className="text-xs font-black uppercase text-emerald-800 flex items-center justify-center gap-1">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Congratulations! 🎉 Reward Received</span>
              </div>
              <div className="text-sm font-black text-slate-950 mt-0.5">{justClaimedText}</div>
            </div>
          )}

          {/* 7-Day Calendar: Days 1–6 Grid */}
          <div className="grid grid-cols-3 gap-2 mb-2.5">
            {DAILY_REWARDS.slice(0, 6).map((item) => {
              const isPast =
                item.day < status.activeDay || (!status.canClaimToday && item.day === status.activeDay);
              const isToday = status.canClaimToday && item.day === status.activeDay;

              return (
                <div
                  key={item.day}
                  className={`relative rounded-2xl p-2 text-center border-2 transition-all ${
                    isToday
                      ? 'bg-gradient-to-b from-amber-200 via-yellow-100 to-amber-200 border-amber-500 animate-gold-pulse scale-[1.03] z-10'
                      : isPast
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  {isToday && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded-full bg-rose-600 text-white text-[8px] font-black uppercase tracking-wider shadow-xs whitespace-nowrap">
                      TODAY
                    </span>
                  )}

                  <div
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      isToday ? 'text-amber-900' : 'text-slate-500'
                    }`}
                  >
                    Day {item.day}
                  </div>

                  <div className="my-1 flex items-center justify-center gap-1">
                    {isPast ? (
                      <div className="w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    ) : (
                      <>
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 border-2 border-amber-700 text-amber-950 flex items-center justify-center">
                          <Coins className="w-4 h-4" />
                        </div>
                        {item.bonusShield && (
                          <div className="w-6 h-6 rounded-full bg-yellow-300 border border-amber-600 text-amber-900 flex items-center justify-center">
                            <Shield className="w-3.5 h-3.5" />
                          </div>
                        )}
                        {item.bonusNitro && (
                          <div className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center">
                            <Flame className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="text-[11px] font-black text-slate-900 leading-tight">
                    {item.coins} Coins
                  </div>
                  {item.bonusShield && !isPast && (
                    <div className="text-[9px] font-extrabold text-amber-800 leading-tight mt-0.5">
                      +1 Shield
                    </div>
                  )}
                  {item.bonusNitro && !isPast && (
                    <div className="text-[9px] font-extrabold text-rose-600 leading-tight mt-0.5">
                      +1 Nitro
                    </div>
                  )}
                  {isPast && (
                    <div className="mt-1 inline-flex items-center justify-center gap-0.5 px-1.5 py-[1px] rounded-full bg-emerald-600 text-white text-[8px] font-black leading-tight whitespace-nowrap">
                      ✓ Claimed
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Day 7 Grand Prize Card with REAL Golden Super Bike Preview */}
          {(() => {
            const day7 = DAILY_REWARDS[6];
            const isPast = !status.canClaimToday && status.activeDay === 7;
            const isToday = status.canClaimToday && status.activeDay === 7;
            return (
              <div
                className={`relative rounded-2xl p-2.5 border-2 flex items-center justify-between gap-2.5 ${
                  isToday
                    ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 border-amber-500 animate-gold-pulse'
                    : isPast
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-gradient-to-r from-amber-100/90 via-yellow-50 to-amber-100/90 border-amber-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GoldenBikePreview />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-700">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      <span>Day 7 · Grand Prize</span>
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-950 leading-tight">
                      {day7.coins} Coins
                    </div>
                    <div className="text-[11px] font-extrabold text-amber-900 leading-tight mt-0.5">
                      + Golden Super Bike!
                    </div>
                    {isPast && (
                      <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">
                        ✓ Claimed
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Claim / Status Action Button */}
          <div className="mt-3.5">
            {status.canClaimToday ? (
              <button
                type="button"
                onClick={handleClaim}
                className="btn-3d-green w-full min-h-[54px] px-5 rounded-2xl bg-gradient-to-r from-emerald-500 via-[#16A34A] to-emerald-600 hover:brightness-105 text-white font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Gift className="w-5 h-5 animate-gift-bounce" />
                <span>CLAIM DAY {status.activeDay} REWARD</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onClose();
                }}
                className="w-full min-h-[48px] px-5 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Check className="w-5 h-5 text-[#16A34A] stroke-[2.8]" />
                <span>✓ Claimed · Come Back Tomorrow!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
