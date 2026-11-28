import React, { useEffect, useRef, useState } from 'react';
import { Clock, Coins, Gem, Sparkles, Trophy, X } from 'lucide-react';
import {
  PAID_SPIN_COST,
  RewardsState,
  SPIN_DIAMOND_COST,
  SPIN_SEGMENTS,
  SpinSegment,
  formatSpinCountdown,
  getFreeSpinStatus,
  pickWeightedSpinIndex,
} from '../game/rewards';
import { sound } from '../game/sound';
import {
  AnimatedCoinsValue,
  FlyingCoinsToWallet,
  SpinningCoin3D,
} from './CoinEffects';

interface SpinWheelModalProps {
  rewards: RewardsState;
  onSpinStarted: (mode: 'free' | 'coins' | 'diamonds') => boolean;
  onSpinWon: (segment: SpinSegment) => string;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

const SPIN_DURATION_MS = 4000; // 4-second dramatic fast-to-slow spin animation

// Precompute exact variable-width visual angles (total = 2π) so JACKPOT (22°) is visibly the smallest sliver!
const TOTAL_VISUAL_DEG = SPIN_SEGMENTS.reduce((acc, s) => acc + s.visualArcDeg, 0);
const SLICE_GEOMETRY = (() => {
  let cursor = -Math.PI / 2;
  return SPIN_SEGMENTS.map((seg) => {
    const arcRad = (seg.visualArcDeg / TOTAL_VISUAL_DEG) * Math.PI * 2;
    const startRad = cursor;
    const endRad = cursor + arcRad;
    const midRad = startRad + arcRad / 2;
    cursor = endRad;
    return { startRad, endRad, midRad, arcRad };
  });
})();

/** Find which slice index currently sits under the top pointer (-PI/2) for a given wheel rotation */
function getSliceIndexAtPointer(rot: number): number {
  const twoPi = Math.PI * 2;
  // Local wheel angle aligned with top pointer (-PI/2) is (-PI/2 - rot)
  let localA = (-Math.PI / 2 - rot) % twoPi;
  if (localA < -Math.PI / 2) localA += twoPi;
  if (localA >= -Math.PI / 2 + twoPi) localA -= twoPi;

  for (let i = 0; i < SLICE_GEOMETRY.length; i++) {
    if (localA >= SLICE_GEOMETRY[i].startRad && localA < SLICE_GEOMETRY[i].endRad) {
      return i;
    }
  }
  return 0;
}

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  rewards,
  onSpinStarted,
  onSpinWon,
  onTriggerConfetti,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const spinningRef = useRef<boolean>(false);
  const pointerBounceRef = useRef<number>(0);
  const lastTickIndexRef = useRef<number>(-1);
  const wonSliceIndexRef = useRef<number | null>(null);

  const [isSpinning, setIsSpinning] = useState(false);
  const [winPopupText, setWinPopupText] = useState<string | null>(null);
  const [wonJackpot, setWonJackpot] = useState(false);
  const [flyBurstKey, setFlyBurstKey] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live countdown ticker while modal is open
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { isFreeReady, remainingMs } = getFreeSpinStatus(rewards, nowMs);
  const canAffordPaidSpin = rewards.walletCoins >= PAID_SPIN_COST;
  const canAffordDiamondSpin = rewards.diamonds >= SPIN_DIAMOND_COST;

  // Big Mela-style glowing wheel renderer (360px logical canvas scaled to ~80% screen width)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const drawWheel = (now: number) => {
      const size = 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2 + 8;
      const outerR = 160;
      const wheelR = 141;
      const rot = rotationRef.current;
      const wonIdx = wonSliceIndexRef.current;

      // Decay pointer flapper kick
      pointerBounceRef.current *= 0.84;

      // Warm golden outer carnival aura behind wheel
      const auraGrad = ctx.createRadialGradient(cx, cy, wheelR, cx, cy, outerR + 14);
      auraGrad.addColorStop(0, 'rgba(250, 204, 21, 0.38)');
      auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 14, 0, Math.PI * 2);
      ctx.fill();

      // Drop shadow under wheel
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.arc(cx, cy + 6, outerR + 2, 0, Math.PI * 2);
      ctx.fill();

      // Outer Golden & Crimson Mela Marquee Bezel
      const bezelGrad = ctx.createRadialGradient(cx, cy, wheelR - 4, cx, cy, outerR);
      bezelGrad.addColorStop(0, '#7F1D1D');
      bezelGrad.addColorStop(0.5, '#DC2626');
      bezelGrad.addColorStop(0.85, '#B45309');
      bezelGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = bezelGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Double shining golden trim rings
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, wheelR + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      // 28 Blinking Golden Mela Marquee Lights around rim
      const bulbCount = 28;
      const chaseSpeed = spinningRef.current ? 65 : wonIdx !== null ? 110 : 240;
      const chasePhase = Math.floor(now / chaseSpeed);
      for (let b = 0; b < bulbCount; b++) {
        const ang = (b * Math.PI * 2) / bulbCount;
        const bx = cx + Math.cos(ang) * (outerR - 9.5);
        const by = cy + Math.sin(ang) * (outerR - 9.5);
        const lit = wonIdx !== null ? (b + chasePhase) % 2 === 0 : (b + chasePhase) % 2 === 0;

        if (lit) {
          const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 9);
          glow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
          glow.addColorStop(0.55, 'rgba(250, 204, 21, 0.5)');
          glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(bx, by, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = lit ? '#FEF9C3' : '#78350F';
        ctx.strokeStyle = lit ? '#F59E0B' : '#451A03';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, lit ? 4.4 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Rotating 8-segment colorful wheel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
        const seg = SPIN_SEGMENTS[i];
        const geo = SLICE_GEOMETRY[i];
        const startA = geo.startRad;
        const endA = geo.endRad;
        const midA = geo.midRad;
        const isWinner = !spinningRef.current && wonIdx === i;

        const sliceGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, wheelR);
        sliceGrad.addColorStop(0, seg.color);
        sliceGrad.addColorStop(1, seg.accentColor);
        ctx.fillStyle = sliceGrad;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, wheelR, startA, endA);
        ctx.closePath();
        ctx.fill();

        // Winning prize slice glows & pulses brightly once wheel stops!
        if (isWinner) {
          const pulse = 0.28 + 0.24 * Math.sin(now / 110);
          ctx.fillStyle = `rgba(254, 249, 195, ${pulse.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, wheelR, startA, endA);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 5;
          ctx.stroke();
        } else {
          ctx.strokeStyle = seg.isJackpot ? '#FEF08A' : 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = seg.isJackpot ? 3 : 2.2;
          ctx.stroke();
        }

        // Slice label rotated cleanly along the radius (tight radial layout for narrow Jackpot sliver!)
        ctx.save();
        if (seg.isJackpot) {
          // Draw radially outward along the narrow 22° sliver so "500 💎 JACKPOT" is razor-sharp!
          ctx.rotate(midA);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = seg.textColor;
          ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('500💎 JACKPOT', wheelR * 0.64, 0);
        } else {
          ctx.rotate(midA + Math.PI / 2);
          if (isWinner) {
            const z = 1 + 0.08 * Math.sin(now / 130);
            ctx.scale(z, z);
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          ctx.fillStyle = seg.textColor;
          const isNarrow = seg.visualArcDeg <= 36;
          ctx.font = isNarrow
            ? '900 13px "Plus Jakarta Sans", sans-serif'
            : '900 15px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(seg.label, 0, -wheelR * 0.68);

          if (seg.subLabel) {
            ctx.font = isNarrow
              ? '800 9px "Plus Jakarta Sans", sans-serif'
              : '800 10.5px "Plus Jakarta Sans", sans-serif';
            ctx.globalAlpha = 0.94;
            ctx.fillText(seg.subLabel, 0, -wheelR * 0.53);
          }
        }
        ctx.restore();

        // Metallic golden rim peg between slices
        const px = Math.cos(startA) * (wheelR - 3);
        const py = Math.sin(startA) * (wheelR - 3);
        ctx.fillStyle = '#FEF9C3';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Center Golden Hub Medallion
      const hubGrad = ctx.createRadialGradient(-5, -5, 4, 0, 0, 34);
      hubGrad.addColorStop(0, '#FEF9C3');
      hubGrad.addColorStop(0.55, '#FACC15');
      hubGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = hubGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#713F12';
      ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPIN', 0, 0.5);

      ctx.restore();

      // Top Mela-style Pointer Flapper (kicks on every peg tick!)
      ctx.save();
      ctx.translate(cx, cy - outerR + 4);
      ctx.rotate(-pointerBounceRef.current);

      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.lineTo(16, -12);
      ctx.lineTo(0, 27);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(0, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(drawWheel);
    };

    rafId = requestAnimationFrame(drawWheel);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const triggerSpin = (mode: 'free' | 'coins' | 'diamonds') => {
    if (spinningRef.current) return;
    if (mode === 'coins' && !canAffordPaidSpin) return;
    if (mode === 'diamonds' && !canAffordDiamondSpin) return;

    const accepted = onSpinStarted(mode);
    if (!accepted) return;

    setWinPopupText(null);
    setWonJackpot(false);
    wonSliceIndexRef.current = null;
    setIsSpinning(true);
    spinningRef.current = true;

    const winIndex = pickWeightedSpinIndex();
    const winGeo = SLICE_GEOMETRY[winIndex];
    const startRot = rotationRef.current;
    // Pointer is at top (-PI/2); slice `winIndex` center sits at top when (midRad + rot) ≡ -PI/2 (mod 2PI)
    const twoPi = Math.PI * 2;
    const desiredMod = (((-Math.PI / 2 - winGeo.midRad) % twoPi) + twoPi) % twoPi;
    const currentMod = ((startRot % twoPi) + twoPi) % twoPi;
    let deltaMod = desiredMod - currentMod;
    if (deltaMod < 0) deltaMod += twoPi;

    const jitter = (Math.random() - 0.5) * winGeo.arcRad * 0.42;
    const extraSpins = 7 * twoPi; // Fast initial whirl over 4 full seconds
    const totalDelta = extraSpins + deltaMod + jitter;
    const targetRot = startRot + totalDelta;

    const startTime = performance.now();
    lastTickIndexRef.current = getSliceIndexAtPointer(startRot);

    const animateSpin = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / SPIN_DURATION_MS);
      // Smooth dramatic ease-out over 4 seconds (fast start -> suspenseful slow-down)
      const eased = 1 - Math.pow(1 - t, 4.4);
      const currentRot = startRot + totalDelta * eased;
      rotationRef.current = currentRot;

      // Crisp "Tick Tick Tick" sound + flapper kick every slice boundary crossing
      const currentSliceIdx = getSliceIndexAtPointer(currentRot);
      if (currentSliceIdx !== lastTickIndexRef.current) {
        lastTickIndexRef.current = currentSliceIdx;
        pointerBounceRef.current = 0.36;
        sound.playWheelTick();
      }

      if (t < 1) {
        requestAnimationFrame(animateSpin);
      } else {
        rotationRef.current = targetRot;
        spinningRef.current = false;
        wonSliceIndexRef.current = winIndex;
        setIsSpinning(false);

        const winningSeg = SPIN_SEGMENTS[winIndex];
        const winMsg = onSpinWon(winningSeg);
        const isJackpotWin = Boolean(winningSeg.isJackpot);
        setWonJackpot(isJackpotWin);
        setWinPopupText(winMsg);
        setFlyBurstKey((k) => k + 1);
        sound.playRewardCelebration();
        onTriggerConfetti();
        if (isJackpotWin) {
          // Triple celebratory confetti burst for ultra-rare 500 Diamonds Jackpot!
          window.setTimeout(() => onTriggerConfetti(), 450);
          window.setTimeout(() => onTriggerConfetti(), 900);
        }
        setNowMs(Date.now());
      }
    };

    requestAnimationFrame(animateSpin);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
      onClick={() => {
        if (isSpinning) return;
        sound.playTap();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="spin-wheel-title"
    >
      <div
        className="relative w-full max-w-[400px] rounded-3xl bg-gradient-to-b from-amber-50 via-white to-amber-50/90 p-3.5 sm:p-5 shadow-2xl border-2 border-amber-400 text-slate-900 text-center max-h-[96dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Flying Golden Coins into Wallet on Win */}
        <FlyingCoinsToWallet burstKey={flyBurstKey} />

        {/* Header: Animated Premium Wallet + Rare Diamonds + SPIN WHEEL Title + Close */}
        <div className="flex items-center justify-between gap-1.5 mb-1">
          <div className="flex items-center gap-1">
            <div className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400 border-2 border-yellow-100 shadow-[0_2px_0_#B45309] px-2 py-0.5 rounded-full">
              <SpinningCoin3D size="sm" />
              <AnimatedCoinsValue
                value={rewards.walletCoins}
                className="text-xs font-black text-amber-950"
              />
            </div>
            <div className="inline-flex items-center gap-1 bg-gradient-to-r from-sky-500 to-indigo-600 border border-sky-200 px-2 py-0.5 rounded-full text-white shadow">
              <Gem className="w-3 h-3 text-cyan-200" />
              <span className="text-xs font-black tabular-nums">{rewards.diamonds}</span>
            </div>
          </div>

          <h2
            id="spin-wheel-title"
            className="font-display font-black text-3xl sm:text-4xl uppercase text-rose-600 tracking-tight leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]"
          >
            SPIN WHEEL
          </h2>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            aria-label="Close Spin Wheel"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BIG Mela-Style Wheel Canvas (~80% of mobile screen width!) */}
        <div className="relative flex items-center justify-center my-1">
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            className="w-[min(80vw,336px)] h-[min(80vw,336px)] block"
            aria-label="8-part Spin Wheel with coins, power-ups, and jackpot"
          />
        </div>

        {/* Big Zooming Glowing Win Popup — Special Huge Banner for JACKPOT 500 DIAMONDS! */}
        {winPopupText && !isSpinning && (
          wonJackpot ? (
            <div className="animate-prize-zoom mb-2.5 px-3.5 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-200 to-yellow-400 border-4 border-yellow-600 shadow-[0_0_32px_rgba(250,204,21,0.85)]">
              <div className="font-display font-black text-lg sm:text-2xl uppercase tracking-wide text-slate-950 leading-tight drop-shadow-xs">
                🎉 JACKPOT! YOU WON 500 DIAMONDS! 🎉
              </div>
              <div className="text-xs font-black text-amber-950 mt-1 uppercase tracking-wider">
                💎 500 Rare Diamonds added to your wallet! 💎
              </div>
            </div>
          ) : (
            <div className="animate-prize-zoom animate-gold-pulse mb-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-300 border-2 border-amber-500">
              <div className="text-sm sm:text-base font-black uppercase tracking-wide text-rose-700 flex items-center justify-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
                <span>CONGRATULATIONS! 🎉</span>
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              </div>
              <div className="text-base sm:text-lg font-black text-slate-950 mt-0.5 leading-tight">
                You Won: {winPopupText}
              </div>
            </div>
          )
        )}

        <div className="text-[10.5px] font-bold text-slate-600 mb-2">
          Free Spin every 4 Hours • Jackpot 500 💎 Ultra Rare (0.02%)
        </div>

        {/* Action Buttons: Free Spin + 20 Diamonds Spin + Coins Spin */}
        <div className="flex flex-col gap-2">
          {isFreeReady ? (
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => triggerSpin('free')}
              className="btn-3d-green w-full min-h-[52px] px-5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white font-extrabold text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-5 h-5 text-yellow-200" />
              <span>{isSpinning ? 'SPINNING...' : 'SPIN FREE!'}</span>
            </button>
          ) : (
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-700 bg-amber-100/80 py-1.5 px-3 rounded-xl border border-amber-300 tabular-nums">
              <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Next Free Spin: {formatSpinCountdown(remainingMs)}</span>
            </div>
          )}

          {/* 1 Spin = 20 Rare Diamonds + 500 Coins Option */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSpinning || !canAffordDiamondSpin}
              onClick={() => triggerSpin('diamonds')}
              className={`min-h-[48px] px-2.5 rounded-2xl font-extrabold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-1.5 transition-all ${
                canAffordDiamondSpin && !isSpinning
                  ? 'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white shadow-[0_3px_0_#1E3A8A] active:translate-y-[1px] cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Gem className="w-4 h-4 shrink-0 text-cyan-200" />
              <span>{isSpinning ? 'SPIN...' : `1 Spin · ${SPIN_DIAMOND_COST} 💎`}</span>
            </button>

            <button
              type="button"
              disabled={isSpinning || !canAffordPaidSpin}
              onClick={() => triggerSpin('coins')}
              className={`min-h-[48px] px-2.5 rounded-2xl font-extrabold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-1.5 transition-all ${
                canAffordPaidSpin && !isSpinning
                  ? 'btn-3d-yellow bg-[#FACC15] hover:bg-[#EAB308] text-slate-950 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Coins className="w-4 h-4 text-amber-800 shrink-0" />
              <span>{isSpinning ? 'SPIN...' : `${PAID_SPIN_COST} Coins`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
