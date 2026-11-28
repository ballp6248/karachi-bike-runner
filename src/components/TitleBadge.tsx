import React from 'react';
import { AchievementId, AchievementSpec, TitleTier, getAchievementById } from '../game/achievements';

interface TitleBadgeProps {
  titleId?: AchievementId | string | null;
  spec?: AchievementSpec | null;
  variant?: 'inline' | 'profile' | 'menu' | 'leaderboard' | 'card';
  locked?: boolean;
  className?: string;
}

/**
 * Exact Tier Title Styling:
 * - Level 1 Easy: GREY, subtle, NO GLOW
 * - Level 2 Medium: LIGHT PINK, Light Glow
 * - Level 3 Hard: YELLOW, Good Glow
 * - Level 4 Very Hard: BLUE, Strong Glow
 * - Level 5 Impossible: RED + CROWN 👑 Icon + Strongest Glow
 */
export function getTitleTierTextStyle(tier: TitleTier, locked = false): {
  colorClass: string;
  textShadow?: string;
  hasCrown: boolean;
  menuPillClass: string;
} {
  if (locked) {
    return {
      colorClass: 'text-slate-500',
      textShadow: 'none',
      hasCrown: tier === 5,
      menuPillClass: 'bg-slate-900/75 border-slate-700/70',
    };
  }

  switch (tier) {
    case 1:
      // LEVEL 1 EASY: GREY COLOUR, subtle, NO GLOW
      return {
        colorClass: 'text-slate-400/90',
        textShadow: 'none',
        hasCrown: false,
        menuPillClass: 'bg-slate-950/75 border-slate-600/50',
      };
    case 2:
      // LEVEL 2 MEDIUM: LIGHT PINK COLOUR, Light Glow
      return {
        colorClass: 'text-pink-300',
        textShadow: '0 0 8px rgba(249,168,212,0.65)',
        hasCrown: false,
        menuPillClass: 'bg-slate-950/80 border-pink-300/45 shadow-[0_0_12px_rgba(249,168,212,0.22)]',
      };
    case 3:
      // LEVEL 3 HARD: YELLOW COLOUR, Good Glow
      return {
        colorClass: 'text-yellow-300',
        textShadow: '0 0 10px rgba(253,224,71,0.85), 0 0 20px rgba(250,204,21,0.45)',
        hasCrown: false,
        menuPillClass:
          'bg-slate-950/82 border-yellow-300/60 shadow-[0_0_16px_rgba(250,204,21,0.35)]',
      };
    case 4:
      // LEVEL 4 VERY HARD: BLUE COLOUR, Strong Glow
      return {
        colorClass: 'text-sky-400',
        textShadow:
          '0 0 12px rgba(56,189,248,0.95), 0 0 24px rgba(14,165,233,0.7), 0 0 34px rgba(59,130,246,0.45)',
        hasCrown: false,
        menuPillClass: 'bg-slate-950/85 border-sky-400/75 shadow-[0_0_22px_rgba(56,189,248,0.45)]',
      };
    case 5:
      // LEVEL 5 IMPOSSIBLE: RED COLOUR + CROWN 👑 + STRONGEST GLOW
      return {
        colorClass: 'text-red-500',
        textShadow:
          '0 0 12px rgba(239,68,68,1), 0 0 24px rgba(220,38,38,0.95), 0 0 38px rgba(239,68,68,0.75)',
        hasCrown: true,
        menuPillClass:
          'bg-gradient-to-r from-red-950/90 via-slate-950/92 to-red-950/90 border-red-500/85 shadow-[0_0_28px_rgba(239,68,68,0.65)]',
      };
  }
}

export const TitleBadge: React.FC<TitleBadgeProps> = ({
  titleId,
  spec: explicitSpec,
  variant = 'inline',
  locked = false,
  className = '',
}) => {
  if (!explicitSpec && titleId === 'weekly-king') {
    const label = '👑 Weekly King';
    const wkTextShadow =
      '0 0 12px rgba(250,204,21,0.95), 0 0 24px rgba(245,158,11,0.75), 0 0 36px rgba(234,179,8,0.5)';
    if (variant === 'menu') {
      return (
        <div
          className={`inline-flex items-center justify-center px-4 py-1.5 rounded-2xl border backdrop-blur-md bg-gradient-to-r from-amber-950/90 via-slate-950/92 to-amber-950/90 border-yellow-400/85 shadow-[0_0_26px_rgba(250,204,21,0.55)] ${className}`}
        >
          <span
            className="font-display font-black text-lg sm:text-2xl tracking-wide leading-none whitespace-nowrap text-yellow-300"
            style={{ textShadow: wkTextShadow }}
          >
            {label}
          </span>
        </div>
      );
    }
    if (variant === 'profile') {
      return (
        <div
          className={`inline-flex items-center gap-1 font-display font-black text-sm sm:text-base tracking-wide leading-tight text-yellow-300 ${className}`}
          style={{ textShadow: wkTextShadow }}
        >
          <span>{label}</span>
        </div>
      );
    }
    if (variant === 'leaderboard') {
      return (
        <div
          className={`text-[10px] sm:text-[11px] font-black tracking-wide leading-tight truncate text-yellow-300 ${className}`}
          style={{ textShadow: wkTextShadow }}
        >
          {label}
        </div>
      );
    }
    return (
      <span
        className={`font-display font-black tracking-wide text-yellow-300 ${className}`}
        style={{ textShadow: wkTextShadow }}
      >
        {label}
      </span>
    );
  }

  const spec = explicitSpec ?? getAchievementById(titleId);
  if (!spec) return null;

  const styleCfg = getTitleTierTextStyle(spec.tier, locked);
  const label = styleCfg.hasCrown ? `👑 ${spec.titleName}` : spec.titleName;

  if (variant === 'menu') {
    return (
      <div
        className={`inline-flex items-center justify-center px-4 py-1.5 rounded-2xl border backdrop-blur-md ${styleCfg.menuPillClass} ${className}`}
      >
        <span
          className={`font-display font-black text-lg sm:text-2xl tracking-wide leading-none whitespace-nowrap ${styleCfg.colorClass}`}
          style={{ textShadow: styleCfg.textShadow }}
        >
          {label}
        </span>
      </div>
    );
  }

  if (variant === 'profile') {
    return (
      <div
        className={`inline-flex items-center gap-1 font-display font-black text-sm sm:text-base tracking-wide leading-tight ${styleCfg.colorClass} ${className}`}
        style={{ textShadow: styleCfg.textShadow }}
      >
        <span>{label}</span>
      </div>
    );
  }

  if (variant === 'leaderboard') {
    return (
      <div
        className={`text-[10px] sm:text-[11px] font-black tracking-wide leading-tight truncate ${styleCfg.colorClass} ${className}`}
        style={{ textShadow: styleCfg.textShadow }}
      >
        {label}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <span
        className={`font-display font-black text-base sm:text-lg tracking-wide leading-tight ${styleCfg.colorClass} ${className}`}
        style={{ textShadow: styleCfg.textShadow }}
      >
        {label}
      </span>
    );
  }

  return (
    <span
      className={`font-black tracking-wide ${styleCfg.colorClass} ${className}`}
      style={{ textShadow: styleCfg.textShadow }}
    >
      {label}
    </span>
  );
};
