import React, { useEffect, useState } from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { ProfileFrameId } from '../game/rank';
import { getAvatarPresetByToken } from '../game/playerLevel';

interface ProfileFrameAvatarProps {
  photoUrl?: string;
  name?: string;
  frameId: ProfileFrameId;
  conquerorSeasonLabel?: string; // e.g. "Season 1 Conqueror"
  size?: 'xs' | 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'rounded';
  showOnlineDot?: boolean;
  online?: boolean;
  className?: string;
}

const SIZE_CONFIG: Record<
  'xs' | 'sm' | 'md' | 'lg',
  {
    outer: string;
    inner: string;
    text: string;
    emoji: string;
    crownClass: string;
    sparkleClass: string;
  }
> = {
  xs: {
    outer: 'w-9 h-9',
    inner: 'w-7 h-7',
    text: 'text-xs',
    emoji: 'text-base',
    crownClass: 'w-3 h-3 -top-2',
    sparkleClass: 'w-2.5 h-2.5',
  },
  sm: {
    outer: 'w-11 h-11',
    inner: 'w-9 h-9',
    text: 'text-base',
    emoji: 'text-xl',
    crownClass: 'w-3.5 h-3.5 -top-2',
    sparkleClass: 'w-2.5 h-2.5',
  },
  md: {
    outer: 'w-14 h-14',
    inner: 'w-11 h-11',
    text: 'text-xl',
    emoji: 'text-2xl',
    crownClass: 'w-4 h-4 -top-2.5',
    sparkleClass: 'w-3 h-3',
  },
  lg: {
    outer: 'w-20 h-20',
    inner: 'w-16 h-16',
    text: 'text-2xl',
    emoji: 'text-4xl',
    crownClass: 'w-5 h-5 -top-3',
    sparkleClass: 'w-3.5 h-3.5',
  },
};

function getCompactSeasonTag(label: string): string {
  const m = label.match(/Season\s+(\d+)/i);
  return m ? `S${m[1]}` : 'S1';
}

/**
 * Displays a player's Photo/Preset Avatar/Initial wrapped ONLY in their equipped Profile Frame.
 * If frameId === 'none', renders a clean unframed avatar (zero frame shown).
 * For Conqueror Frame, displays the permanent Season label (e.g. "Season 1 Conqueror").
 */
export const ProfileFrameAvatar: React.FC<ProfileFrameAvatarProps> = ({
  photoUrl,
  name = 'R',
  frameId,
  conquerorSeasonLabel,
  size = 'sm',
  shape = 'circle',
  showOnlineDot = false,
  online = false,
  className = '',
}) => {
  const cfg = SIZE_CONFIG[size];
  const initial = (name || 'R').trim().slice(0, 1).toUpperCase() || 'R';
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const innerRadiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[13px]';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const presetAvatar = getAvatarPresetByToken(photoUrl);

  const avatarContent = presetAvatar ? (
    <div
      className={`w-full h-full bg-gradient-to-br ${presetAvatar.bgClass} flex items-center justify-center select-none`}
      aria-label={presetAvatar.label}
    >
      <span className={`${cfg.emoji} leading-none drop-shadow`}>{presetAvatar.emoji}</span>
    </div>
  ) : photoUrl && !imgFailed ? (
    <img
      src={photoUrl}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="w-full h-full object-cover"
    />
  ) : (
    <span
      className={`font-display font-black ${cfg.text} text-white leading-none drop-shadow select-none`}
    >
      {initial}
    </span>
  );

  // NO FRAME EQUIPPED — clean plain avatar, zero frame ornaments
  if (frameId === 'none') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${cfg.inner} ${radiusClass} bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 border-2 border-emerald-300/80 shadow-sm ${className}`}
      >
        <div
          className={`w-full h-full ${radiusClass} overflow-hidden flex items-center justify-center`}
        >
          {avatarContent}
        </div>
        {showOnlineDot && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
              online ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        )}
      </div>
    );
  }

  // DIAMOND FRAME — Normal Frame (clean crisp cyan crystal border)
  if (frameId === 'diamond') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${cfg.outer} ${radiusClass} p-[3px] bg-gradient-to-br from-cyan-200 via-sky-400 to-blue-500 shadow-[0_0_10px_rgba(56,189,248,0.45)] ${className}`}
      >
        <div
          className={`w-full h-full ${innerRadiusClass} bg-slate-950 p-[1.5px] flex items-center justify-center`}
        >
          <div
            className={`w-full h-full ${innerRadiusClass} bg-gradient-to-br from-emerald-500 to-teal-700 overflow-hidden flex items-center justify-center`}
          >
            {avatarContent}
          </div>
        </div>
        <span
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-cyan-200 border border-sky-700 shadow-xs pointer-events-none"
          aria-hidden="true"
        />
        {showOnlineDot && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
              online ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        )}
      </div>
    );
  }

  // PLATINUM FRAME — Normal se Thoda Acha Frame
  if (frameId === 'platinum') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${cfg.outer} ${radiusClass} p-[3.5px] bg-gradient-to-tr from-slate-400 via-white to-sky-300 shadow-[0_0_14px_rgba(148,163,184,0.65),inset_0_0_4px_rgba(255,255,255,0.85)] ${className}`}
      >
        <span
          className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-3 rounded-full bg-gradient-to-b from-white via-sky-200 to-slate-500 border border-slate-700 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute -right-1 top-1/2 -translate-y-1/2 w-1.5 h-3 rounded-full bg-gradient-to-b from-white via-sky-200 to-slate-500 border border-slate-700 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-3.5 h-1.5 rounded-full bg-gradient-to-r from-sky-300 via-white to-sky-300 border border-slate-600 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className={`w-full h-full ${innerRadiusClass} bg-slate-950 p-[2px] flex items-center justify-center`}
        >
          <div
            className={`w-full h-full ${innerRadiusClass} bg-gradient-to-br from-emerald-500 to-teal-700 overflow-hidden flex items-center justify-center ring-1 ring-sky-200/70`}
          >
            {avatarContent}
          </div>
        </div>
        {showOnlineDot && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
              online ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        )}
      </div>
    );
  }

  // CROWN FRAME — Diamond se Acha Wala Frame
  if (frameId === 'crown') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${cfg.outer} ${radiusClass} p-[3.5px] bg-gradient-to-tr from-fuchsia-600 via-amber-300 to-purple-500 shadow-[0_0_16px_rgba(217,70,239,0.7),0_0_24px_rgba(250,204,21,0.45)] ${className}`}
      >
        <Crown
          className={`absolute left-1/2 -translate-x-1/2 ${cfg.crownClass} text-amber-300 fill-yellow-400 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] z-20 pointer-events-none`}
          aria-hidden="true"
        />
        <span
          className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-fuchsia-300 border border-amber-300 shadow-[0_0_6px_rgba(232,121,249,0.9)] pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-fuchsia-300 border border-amber-300 shadow-[0_0_6px_rgba(232,121,249,0.9)] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className={`w-full h-full ${innerRadiusClass} bg-slate-950 p-[2px] flex items-center justify-center`}
        >
          <div
            className={`w-full h-full ${innerRadiusClass} bg-gradient-to-br from-emerald-500 to-teal-700 overflow-hidden flex items-center justify-center ring-1 ring-amber-300/80`}
          >
            {avatarContent}
          </div>
        </div>
        {showOnlineDot && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
              online ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        )}
      </div>
    );
  }

  // WEEKLY KING FRAME — Special 1st Place Weekly Tournament Golden Crown Frame
  if (frameId === 'weekly-king') {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${cfg.outer} ${radiusClass} p-[3.5px] bg-gradient-to-tr from-amber-500 via-yellow-200 to-orange-500 shadow-[0_0_18px_rgba(250,204,21,0.85),0_0_28px_rgba(245,158,11,0.5)] ${className}`}
        title="Weekly King"
      >
        <Crown
          className={`absolute left-1/2 -translate-x-1/2 ${cfg.crownClass} text-yellow-200 fill-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,1)] z-20 pointer-events-none`}
          aria-hidden="true"
        />
        <Sparkles
          className={`absolute -top-1 -right-1 ${cfg.sparkleClass} text-yellow-100 animate-frame-sparkle z-20 pointer-events-none`}
          aria-hidden="true"
        />
        <span
          className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-full bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-500 border border-yellow-200 shadow-[0_0_8px_rgba(250,204,21,0.9)] pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute -right-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-full bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-500 border border-yellow-200 shadow-[0_0_8px_rgba(250,204,21,0.9)] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className={`w-full h-full ${innerRadiusClass} bg-slate-950 p-[2px] flex items-center justify-center`}
        >
          <div
            className={`w-full h-full ${innerRadiusClass} bg-gradient-to-br from-emerald-500 to-teal-700 overflow-hidden flex items-center justify-center ring-2 ring-yellow-300`}
          >
            {avatarContent}
          </div>
        </div>
        {size === 'lg' || size === 'md' ? (
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1.5 py-[0.5px] rounded bg-gradient-to-r from-amber-950 via-amber-700 to-amber-950 border border-yellow-300 text-[7px] font-black uppercase tracking-tight text-yellow-100 shadow pointer-events-none">
            WEEKLY KING
          </span>
        ) : (
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1 py-0 rounded bg-amber-950 border border-yellow-300 text-[6px] font-black uppercase text-yellow-200 leading-tight shadow pointer-events-none">
            WK
          </span>
        )}
        {showOnlineDot && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 z-30 ${
              online ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        )}
      </div>
    );
  }

  // CONQUEROR FRAME — Top 3 Only 24K Golden Glow Frame with Permanent Season Ribbon (e.g. "Season 1 Conqueror")
  const resolvedLabel = (conquerorSeasonLabel || '').trim() || 'Season 1 Conqueror';
  const compactTag = getCompactSeasonTag(resolvedLabel);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${cfg.outer} ${radiusClass} animate-conqueror-glow ${className}`}
      title={resolvedLabel}
    >
      {/* Spinning 24K Golden Energy Halo */}
      <div
        className={`absolute inset-0 ${radiusClass} animate-conqueror-spin pointer-events-none`}
        style={{
          background:
            'conic-gradient(from 0deg, #FEF9C3, #FACC15, #EA580C, #FDE047, #FFFFFF, #F59E0B, #FEF9C3)',
        }}
        aria-hidden="true"
      />
      {/* Top Blazing Conqueror Crown */}
      <Crown
        className={`absolute left-1/2 -translate-x-1/2 ${cfg.crownClass} text-yellow-100 fill-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,1)] z-20 pointer-events-none`}
        aria-hidden="true"
      />
      {/* Shimmering Golden Corner Sparkles */}
      <Sparkles
        className={`absolute -top-1 -right-1 ${cfg.sparkleClass} text-yellow-200 animate-frame-sparkle z-20 pointer-events-none`}
        aria-hidden="true"
      />
      <Sparkles
        className={`absolute -bottom-1 -left-1 ${cfg.sparkleClass} text-amber-300 animate-frame-sparkle z-20 pointer-events-none`}
        aria-hidden="true"
      />
      {/* Golden Wing Flares */}
      <span
        className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2 h-4 rounded-full bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-600 border border-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.95)] z-10 pointer-events-none"
        aria-hidden="true"
      />
      <span
        className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2 h-4 rounded-full bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-600 border border-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.95)] z-10 pointer-events-none"
        aria-hidden="true"
      />

      {/* Inner Avatar Container */}
      <div
        className={`relative z-10 w-[calc(100%-7px)] h-[calc(100%-7px)] ${innerRadiusClass} bg-slate-950 p-[2px] flex items-center justify-center`}
      >
        <div
          className={`w-full h-full ${innerRadiusClass} bg-gradient-to-br from-emerald-500 to-teal-700 overflow-hidden flex items-center justify-center ring-2 ring-yellow-200`}
        >
          {avatarContent}
        </div>
      </div>

      {/* Permanent Season Conqueror Ribbon inscribed on the Golden Frame */}
      {size === 'lg' ? (
        <span
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1.5 py-[1px] rounded-md bg-gradient-to-r from-amber-950 via-amber-800 to-amber-950 border border-yellow-200 text-[7.5px] font-black uppercase tracking-tight text-yellow-200 shadow-[0_2px_6px_rgba(0,0,0,0.9)] pointer-events-none"
        >
          {resolvedLabel}
        </span>
      ) : size === 'md' ? (
        <span
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1.5 py-[0.5px] rounded bg-amber-950 border border-yellow-300 text-[7px] font-black uppercase tracking-tight text-yellow-200 shadow pointer-events-none"
        >
          {resolvedLabel}
        </span>
      ) : (
        <span
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1 py-0 rounded bg-amber-950 border border-yellow-300 text-[6.5px] font-black uppercase text-yellow-200 leading-tight shadow pointer-events-none"
        >
          {compactTag}
        </span>
      )}

      {showOnlineDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 z-30 ${
            online ? 'bg-emerald-400' : 'bg-slate-500'
          }`}
        />
      )}
    </div>
  );
};
