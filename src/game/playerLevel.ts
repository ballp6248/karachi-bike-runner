// Career Player Level, Race XP Progression & Rider Avatar Presets

export const XP_PER_PLAYER_LEVEL = 1000;
export const RACE_WIN_XP = 100;
export const RACE_LOSS_XP = 30;
export const LEVEL_UP_COIN_REWARD = 50;
export const MAX_PLAYER_LEVEL = 99;

export interface RaceXpResult {
  previousLevel: number;
  newLevel: number;
  newXp: number;
  xpGained: number;
  levelsGained: number;
  coinsRewarded: number;
}

/**
 * Awards race XP after every finished race:
 * - Win: +100 XP
 * - Lose: +30 XP
 * Every 1,000 XP advances the player by 1 Level and awards +50 Coins per level up.
 */
export function awardRaceXp(
  currentLevel: number,
  currentXp: number,
  isWin: boolean
): RaceXpResult {
  const safeLevel = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(currentLevel || 1)));
  const safeXp = Math.max(0, Math.floor(currentXp || 0));
  const xpGained = isWin ? RACE_WIN_XP : RACE_LOSS_XP;

  if (safeLevel >= MAX_PLAYER_LEVEL) {
    return {
      previousLevel: safeLevel,
      newLevel: MAX_PLAYER_LEVEL,
      newXp: XP_PER_PLAYER_LEVEL,
      xpGained,
      levelsGained: 0,
      coinsRewarded: 0,
    };
  }

  let level = safeLevel;
  let xp = safeXp + xpGained;
  let levelsGained = 0;

  while (xp >= XP_PER_PLAYER_LEVEL && level < MAX_PLAYER_LEVEL) {
    xp -= XP_PER_PLAYER_LEVEL;
    level += 1;
    levelsGained += 1;
  }

  if (level >= MAX_PLAYER_LEVEL) {
    xp = XP_PER_PLAYER_LEVEL;
  }

  return {
    previousLevel: safeLevel,
    newLevel: level,
    newXp: xp,
    xpGained,
    levelsGained,
    coinsRewarded: levelsGained * LEVEL_UP_COIN_REWARD,
  };
}

export interface LevelBarProgress {
  level: number;
  nextLevel: number;
  currentXp: number;
  requiredXp: number;
  xpRemaining: number;
  percent: number;
  isMaxLevel: boolean;
}

export function getLevelBarProgress(level: number, xp: number): LevelBarProgress {
  const safeLevel = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level || 1)));
  const isMaxLevel = safeLevel >= MAX_PLAYER_LEVEL;
  const safeXp = isMaxLevel
    ? XP_PER_PLAYER_LEVEL
    : Math.max(0, Math.min(XP_PER_PLAYER_LEVEL - 1, Math.floor(xp || 0)));
  const xpRemaining = isMaxLevel ? 0 : XP_PER_PLAYER_LEVEL - safeXp;
  const percent = isMaxLevel
    ? 100
    : Math.min(100, Math.max(0, Math.round((safeXp / XP_PER_PLAYER_LEVEL) * 100)));

  return {
    level: safeLevel,
    nextLevel: isMaxLevel ? MAX_PLAYER_LEVEL : safeLevel + 1,
    currentXp: safeXp,
    requiredXp: XP_PER_PLAYER_LEVEL,
    xpRemaining,
    percent,
    isMaxLevel,
  };
}

export interface ProfileAvatarPreset {
  token: string;
  label: string;
  emoji: string;
  bgClass: string;
}

export const PROFILE_AVATAR_PRESETS: ProfileAvatarPreset[] = [
  {
    token: 'avatar:neon-rider',
    label: 'Neon Rider',
    emoji: '🏍️',
    bgClass: 'from-emerald-500 via-teal-600 to-cyan-700',
  },
  {
    token: 'avatar:turbo-helmet',
    label: 'Turbo Helmet',
    emoji: '🪖',
    bgClass: 'from-amber-400 via-orange-500 to-red-600',
  },
  {
    token: 'avatar:karachi-king',
    label: 'Street King',
    emoji: '👑',
    bgClass: 'from-yellow-400 via-amber-500 to-orange-600',
  },
  {
    token: 'avatar:lightning',
    label: 'Nitro Flash',
    emoji: '⚡',
    bgClass: 'from-sky-400 via-blue-600 to-indigo-800',
  },
  {
    token: 'avatar:fire-racer',
    label: 'Blaze Racer',
    emoji: '🔥',
    bgClass: 'from-rose-500 via-red-600 to-orange-700',
  },
  {
    token: 'avatar:night-wolf',
    label: 'Night Wolf',
    emoji: '🐺',
    bgClass: 'from-violet-500 via-purple-700 to-slate-900',
  },
  {
    token: 'avatar:dragon',
    label: 'Dragon Rider',
    emoji: '🐉',
    bgClass: 'from-lime-400 via-emerald-600 to-teal-900',
  },
  {
    token: 'avatar:eagle',
    label: 'Highway Hawk',
    emoji: '🦅',
    bgClass: 'from-cyan-400 via-sky-600 to-slate-800',
  },
  {
    token: 'avatar:trophy',
    label: 'Champion',
    emoji: '🏆',
    bgClass: 'from-amber-300 via-yellow-500 to-amber-700',
  },
  {
    token: 'avatar:checkered',
    label: 'Pro Racer',
    emoji: '🏁',
    bgClass: 'from-slate-500 via-slate-700 to-slate-950',
  },
  {
    token: 'avatar:lion',
    label: 'Karachi Lion',
    emoji: '🦁',
    bgClass: 'from-orange-400 via-amber-600 to-red-800',
  },
  {
    token: 'avatar:rocket',
    label: 'Hyper Jet',
    emoji: '🚀',
    bgClass: 'from-fuchsia-500 via-purple-600 to-indigo-900',
  },
];

export function getAvatarPresetByToken(photoUrl?: string): ProfileAvatarPreset | null {
  if (!photoUrl || !photoUrl.startsWith('avatar:')) return null;
  return PROFILE_AVATAR_PRESETS.find((p) => p.token === photoUrl) ?? null;
}
