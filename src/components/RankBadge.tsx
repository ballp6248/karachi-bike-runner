import React, { useId } from 'react';
import { RankId } from '../game/rank';

interface RankBadgeProps {
  rankId: RankId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg', number> = {
  xs: 26,
  sm: 38,
  md: 56,
  lg: 108,
};

interface Palette {
  outerA: string;
  outerB: string;
  outerC: string;
  innerA: string;
  innerB: string;
  wingA: string;
  wingB: string;
  gemA: string;
  gemB: string;
  stroke: string;
  glow: string;
  stars: number;
  isDiamond?: boolean;
  isKing?: boolean;
}

const PALETTES: Record<RankId, Palette> = {
  bronze: {
    outerA: '#F59E0B',
    outerB: '#B45309',
    outerC: '#78350F',
    innerA: '#92400E',
    innerB: '#451A03',
    wingA: '#D97706',
    wingB: '#78350F',
    gemA: '#FDE68A',
    gemB: '#D97706',
    stroke: '#451A03',
    glow: 'rgba(217, 119, 6, 0.5)',
    stars: 1,
  },
  silver: {
    outerA: '#F8FAFC',
    outerB: '#CBD5E1',
    outerC: '#64748B',
    innerA: '#475569',
    innerB: '#1E293B',
    wingA: '#E2E8F0',
    wingB: '#64748B',
    gemA: '#FFFFFF',
    gemB: '#94A3B8',
    stroke: '#334155',
    glow: 'rgba(226, 232, 240, 0.65)',
    stars: 2,
  },
  gold: {
    outerA: '#FEF9C3',
    outerB: '#FACC15',
    outerC: '#B45309',
    innerA: '#CA8A04',
    innerB: '#713F12',
    wingA: '#FDE047',
    wingB: '#CA8A04',
    gemA: '#FFFFFF',
    gemB: '#F59E0B',
    stroke: '#713F12',
    glow: 'rgba(250, 204, 21, 0.78)',
    stars: 3,
  },
  platinum: {
    outerA: '#E0F2FE',
    outerB: '#38BDF8',
    outerC: '#0369A1',
    innerA: '#0284C7',
    innerB: '#0C4A6E',
    wingA: '#7DD3FC',
    wingB: '#0284C7',
    gemA: '#FFFFFF',
    gemB: '#38BDF8',
    stroke: '#0C4A6E',
    glow: 'rgba(56, 189, 248, 0.85)',
    stars: 3,
  },
  diamond: {
    outerA: '#ECFEFF',
    outerB: '#67E8F9',
    outerC: '#4F46E5',
    innerA: '#3B82F6',
    innerB: '#312E81',
    wingA: '#A5F3FC',
    wingB: '#6366F1',
    gemA: '#FFFFFF',
    gemB: '#22D3EE',
    stroke: '#1E1B4B',
    glow: 'rgba(103, 232, 249, 0.92)',
    stars: 3,
    isDiamond: true,
  },
  crown: {
    outerA: '#F5D0FE',
    outerB: '#D946EF',
    outerC: '#7E22CE',
    innerA: '#A21CAF',
    innerB: '#4A044E',
    wingA: '#FDE047',
    wingB: '#C026D3',
    gemA: '#FEF08A',
    gemB: '#F59E0B',
    stroke: '#4A044E',
    glow: 'rgba(217, 70, 239, 0.92)',
    stars: 3,
    isKing: true,
  },
  conqueror: {
    outerA: '#FEF9C3',
    outerB: '#FACC15',
    outerC: '#B45309',
    innerA: '#DC2626',
    innerB: '#7F1D1D',
    wingA: '#FEF08A',
    wingB: '#D97706',
    gemA: '#FFFFFF',
    gemB: '#FDE047',
    stroke: '#713F12',
    glow: 'rgba(253, 224, 71, 0.98)',
    stars: 3,
    isKing: true,
  },
};

export const RankBadge: React.FC<RankBadgeProps> = ({
  rankId,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const px = SIZE_MAP[size];
  const p = PALETTES[rankId] ?? PALETTES.bronze;
  const showSheen = size !== 'xs';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: px, height: px }}
      aria-hidden="true"
    >
      {/* Conqueror / Crown / Diamond / Platinum radiant aura */}
      {(p.isKing || p.isDiamond || rankId === 'platinum' || rankId === 'gold') && (
        <span
          className={`absolute inset-0 rounded-full pointer-events-none ${
            p.isKing ? 'animate-king-aura' : ''
          }`}
          style={{
            background: `radial-gradient(circle, ${p.glow} 0%, rgba(0,0,0,0) 70%)`,
            transform: p.isKing ? 'scale(1.22)' : 'scale(1.1)',
          }}
        />
      )}

      <svg
        viewBox="0 0 100 100"
        width={px}
        height={px}
        className="relative z-10 overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <linearGradient id={`outer-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.outerA} />
            <stop offset="52%" stopColor={p.outerB} />
            <stop offset="100%" stopColor={p.outerC} />
          </linearGradient>
          <linearGradient id={`inner-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={p.innerA} />
            <stop offset="100%" stopColor={p.innerB} />
          </linearGradient>
          <linearGradient id={`wing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.wingA} />
            <stop offset="100%" stopColor={p.wingB} />
          </linearGradient>
          <linearGradient id={`gem-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.gemA} />
            <stop offset="100%" stopColor={p.gemB} />
          </linearGradient>
          <clipPath id={`clip-${uid}`}>
            <path d="M50 14 L82 26 L77 65 L50 88 L23 65 L18 26 Z" />
          </clipPath>
        </defs>

        {/* Side Battle Wings (PUBG / Free Fire ranked emblem silhouette) */}
        <path
          d="M21 30 L5 24 L11 40 L4 44 L15 54 L9 58 L23 63 Z"
          fill={`url(#wing-${uid})`}
          stroke={p.stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M79 30 L95 24 L89 40 L96 44 L85 54 L91 58 L77 63 Z"
          fill={`url(#wing-${uid})`}
          stroke={p.stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Karachi King Royal Crown on top */}
        {p.isKing && (
          <g>
            <path
              d="M29 22 L33 6 L43 16 L50 3 L57 16 L67 6 L71 22 Z"
              fill={`url(#outer-${uid})`}
              stroke="#713F12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="50" cy="4.5" r="2.6" fill="#FFFFFF" />
            <circle cx="33" cy="7.5" r="2.2" fill="#FEF08A" />
            <circle cx="67" cy="7.5" r="2.2" fill="#FEF08A" />
            <circle cx="50" cy="17" r="2.6" fill="#EF4444" />
          </g>
        )}

        {/* Outer Metallic Crest Shield */}
        <path
          d="M50 14 L82 26 L77 65 L50 88 L23 65 L18 26 Z"
          fill={`url(#outer-${uid})`}
          stroke={p.stroke}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        {/* Inner Shield Face */}
        <path
          d="M50 21 L75 31 L71 62 L50 80 L29 62 L25 31 Z"
          fill={`url(#inner-${uid})`}
          stroke={p.outerA}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Center Emblem: Diamond Gem, King Star Crown Crest, or Chevron Emblem */}
        {p.isDiamond ? (
          <g>
            <polygon
              points="50,29 67,46 50,70 33,46"
              fill={`url(#gem-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <polyline
              points="33,46 50,49 67,46"
              fill="none"
              stroke="#0284C7"
              strokeWidth="1.4"
              opacity="0.7"
            />
            <line x1="50" y1="29" x2="50" y2="70" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.85" />
          </g>
        ) : p.isKing ? (
          <g>
            <polygon
              points="50,30 55,43 69,43 58,52 62,66 50,57 38,66 42,52 31,43 45,43"
              fill={`url(#outer-${uid})`}
              stroke="#FEF9C3"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="50" cy="49" r="5" fill="#FFFFFF" opacity="0.9" />
          </g>
        ) : (
          <g>
            {/* Racing Chevron + Center Gem */}
            <path
              d="M35 55 L50 67 L65 55 L65 62 L50 74 L35 62 Z"
              fill={`url(#outer-${uid})`}
            />
            <polygon
              points="50,30 61,44 50,58 39,44"
              fill={`url(#gem-${uid})`}
              stroke={p.outerA}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Bottom Tier Stars */}
        {!p.isKing && (
          <g>
            {Array.from({ length: p.stars }).map((_, idx) => {
              const offset = (idx - (p.stars - 1) / 2) * 14;
              const cx = 50 + offset;
              const cy = 89;
              return (
                <polygon
                  key={idx}
                  points={`${cx},${cy - 5} ${cx + 1.6},${cy - 1.4} ${cx + 5.2},${cy - 1.2} ${cx + 2.4},${cy + 1.2} ${cx + 3.4},${cy + 4.8} ${cx},${cy + 2.6} ${cx - 3.4},${cy + 4.8} ${cx - 2.4},${cy + 1.2} ${cx - 5.2},${cy - 1.2} ${cx - 1.6},${cy - 1.4}`}
                  fill={p.outerA}
                  stroke={p.stroke}
                  strokeWidth="1.1"
                />
              );
            })}
          </g>
        )}

        {/* Animated Diagonal Light Sheen */}
        {showSheen && (
          <g clipPath={`url(#clip-${uid})`}>
            <rect
              x="0"
              y="10"
              width="24"
              height="85"
              fill="rgba(255,255,255,0.42)"
              className="animate-rank-sheen"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
