import React, { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates a numeric coin balance upward (or downward) with a brief scale pop on gain.
 */
interface AnimatedCoinsValueProps {
  value: number;
  className?: string;
}

export const AnimatedCoinsValue: React.FC<AnimatedCoinsValueProps> = ({ value, className = '' }) => {
  const [displayed, setDisplayed] = useState(value);
  const [bumping, setBumping] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = value;

    if (startVal === endVal) {
      setDisplayed(endVal);
      return;
    }

    const increased = endVal > startVal;
    if (increased) setBumping(true);

    const duration = increased ? 720 : 320;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth cubic ease-out for crisp casino/arcade count-up feel
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(startVal + (endVal - startVal) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayed(endVal);
        setBumping(false);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <span
      className={`inline-block tabular-nums transition-transform duration-150 ${
        bumping ? 'scale-115 text-amber-900' : 'scale-100'
      } ${className}`}
    >
      {displayed.toLocaleString()}
    </span>
  );
};

/**
 * 3D-like spinning golden coin medallion icon.
 */
interface SpinningCoin3DProps {
  size?: 'sm' | 'md';
}

export const SpinningCoin3D: React.FC<SpinningCoin3DProps> = ({ size = 'md' }) => {
  const dims = size === 'sm' ? 'w-5 h-5 text-[10px]' : 'w-6 h-6 text-xs';
  return (
    <span
      className={`animate-coin-3d relative inline-flex items-center justify-center rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 border-2 border-yellow-100 shadow-[0_2px_6px_rgba(180,83,9,0.55),inset_0_1px_2px_rgba(255,255,255,0.9)] font-black text-amber-950 shrink-0 ${dims}`}
      aria-hidden="true"
    >
      <span className="leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">★</span>
    </span>
  );
};

/**
 * Golden coins arcing up from the Spin Wheel center straight into the top-left wallet pill!
 */
interface FlyingCoinsToWalletProps {
  burstKey: number;
}

const FLY_COINS = [
  { delay: 0, midX: -28, midY: -55, endX: -115, endY: -215 },
  { delay: 45, midX: 18, midY: -62, endX: -108, endY: -220 },
  { delay: 85, midX: -46, midY: -36, endX: -122, endY: -210 },
  { delay: 125, midX: 34, midY: -42, endX: -112, endY: -218 },
  { delay: 165, midX: -14, midY: -75, endX: -118, endY: -214 },
  { delay: 205, midX: 22, midY: -28, endX: -110, endY: -216 },
  { delay: 245, midX: -36, midY: -68, endX: -120, endY: -212 },
  { delay: 285, midX: 8, midY: -50, endX: -114, endY: -218 },
  { delay: 325, midX: -24, midY: -38, endX: -116, endY: -215 },
  { delay: 365, midX: 30, midY: -65, endX: -111, endY: -217 },
  { delay: 405, midX: -42, midY: -52, endX: -119, endY: -213 },
  { delay: 445, midX: 14, midY: -72, endX: -113, endY: -216 },
];

export const FlyingCoinsToWallet: React.FC<FlyingCoinsToWalletProps> = ({ burstKey }) => {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (burstKey <= 0) return;
    setVisibleKey(burstKey);
    const t = window.setTimeout(() => setVisibleKey(0), 1450);
    return () => window.clearTimeout(t);
  }, [burstKey]);

  if (visibleKey === 0) return null;

  return (
    <div
      key={visibleKey}
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
      aria-hidden="true"
    >
      {FLY_COINS.map((c, idx) => (
        <span
          key={idx}
          className="animate-coin-fly absolute w-7 h-7 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 border-2 border-yellow-100 shadow-[0_3px_10px_rgba(245,158,11,0.75)] flex items-center justify-center text-[11px] font-black text-amber-950"
          style={
            {
              animationDelay: `${c.delay}ms`,
              '--mid-x': `${c.midX}px`,
              '--mid-y': `${c.midY}px`,
              '--end-x': `${c.endX}px`,
              '--end-y': `${c.endY}px`,
            } as React.CSSProperties
          }
        >
          ★
        </span>
      ))}
    </div>
  );
};

/**
 * Full-screen golden Coin Rain overlay triggered when claiming Daily Reward!
 */
interface CoinRainOverlayProps {
  triggerKey: number;
}

const RAIN_COINS = Array.from({ length: 28 }, (_, i) => ({
  leftPct: ((i * 37 + 11) % 94) + 3,
  delayMs: (i % 10) * 85 + Math.floor(i / 10) * 140,
  durSec: 1.25 + (i % 5) * 0.22,
  driftX: ((i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 9)),
  sizePx: 22 + (i % 3) * 5,
}));

export const CoinRainOverlay: React.FC<CoinRainOverlayProps> = ({ triggerKey }) => {
  const [activeKey, setActiveKey] = useState(0);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setActiveKey(triggerKey);
    const t = window.setTimeout(() => setActiveKey(0), 2600);
    return () => window.clearTimeout(t);
  }, [triggerKey]);

  if (activeKey === 0) return null;

  return (
    <div
      key={activeKey}
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {RAIN_COINS.map((c, idx) => (
        <span
          key={idx}
          className="animate-coin-rain absolute -top-10 rounded-full bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-600 border-2 border-yellow-100 shadow-[0_3px_10px_rgba(245,158,11,0.65)] flex items-center justify-center font-black text-amber-950"
          style={
            {
              left: `${c.leftPct}%`,
              width: `${c.sizePx}px`,
              height: `${c.sizePx}px`,
              fontSize: `${Math.round(c.sizePx * 0.45)}px`,
              animationDelay: `${c.delayMs}ms`,
              '--rain-dur': `${c.durSec}s`,
              '--drift-x': `${c.driftX}px`,
            } as React.CSSProperties
          }
        >
          ★
        </span>
      ))}
    </div>
  );
};
