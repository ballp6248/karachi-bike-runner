// Season 1 ROYAL PASS ("KARACHI KA KING") — 100 RP Levels, Free & Premium Tracks, Mega Milestones (25/50/75/100), RP Missions & Persistence

import { BikeId } from './config';
import { BikeSkinId } from './shop';

export const PREMIUM_PASS_COST = 5000; // Legacy export kept for compatibility (Premium is Diamonds-only!)
export const PREMIUM_PLUS_25_COST = 10000;
export const PREMIUM_PASS_DIAMOND_COST = 300; // Premium Royal Pass = 300 Diamonds ONLY (No Coins!)
export const PREMIUM_PLUS_25_DIAMOND_COST = 250; // Optional Premium + 25 Levels = 250 Diamonds ONLY
export const MYTHIC_SUIT_EARLY_DIAMOND_COST = 500;
export const MAX_REWARD_DIAMONDS = 50; // Premium Diamond milestones grant 50 Diamonds each (RP 9, 28, 46, 64, 84, 99)
export const SEASON_TOTAL_DIAMONDS = 300; // 6 Premium Diamond levels × 50 Diamonds = 300 Total (Free Pass = 0 Diamonds)
export const PREMIUM_COIN_LEVELS_TOTAL = 36100; // 76 Premium Coin levels (100 -> 850 by +10)
export const XP_PER_BP_LEVEL = 100;
export const MAX_BP_LEVEL = 100;
export const SEASON_DURATION_DAYS = 60; // 2 Months (60 Days) — auto-rollover after 2 months
export const SEASON_DURATION_MS = SEASON_DURATION_DAYS * 24 * 60 * 60 * 1000;

export const PREMIUM_DIAMOND_LEVELS = new Set<number>([9, 28, 46, 64, 84, 99]);

/** Duplicate item replacement value in Coins (never grants Diamonds so Diamonds stay strictly on the 6 Premium levels) */
export function getDuplicateReplacementCoins(reward: BpRewardSpec): number {
  if (reward.bikeId) return 500;
  if (reward.skinId || reward.jacketId || reward.dragonSkin || reward.kind === 'dragon') return 300;
  return 200;
}

export type BpHelmetId =
  | 'none'
  | 'black-gold-helmet'
  | 'emerald-karachi-helmet'
  | 'neon-cyber-helmet'
  | 'fire-helmet'
  | 'golden-helmet'
  | 'king-crown-helmet';

export type BpTrailId =
  | 'none'
  | 'small-trail'
  | 'fire-trail'
  | 'rainbow-trail'
  | 'diamond-trail';

export type BpJacketId =
  | 'none'
  | 'street-emerald-jacket'
  | 'neon-rider-jacket'
  | 'thunder-jacket'
  | 'fire-jacket'
  | 'king-jacket';

export type CharacterSkinId =
  | 'default'
  | 'karachi-street'
  | 'neon-cyber'
  | 'dragon-rider'
  | 'karachi-king-mythic';

export interface BpCosmeticsLoadout {
  helmet: BpHelmetId;
  trail: BpTrailId;
  jacket: BpJacketId;
  characterSkin: CharacterSkinId;
  dragonSkin: boolean;
  plateCode?: string;
  title?: string;
  horn?: 'default' | 'classic-horn' | 'thunder-horn';
}

export type BpRewardKind =
  | 'coins'
  | 'diamonds'
  | 'powerup'
  | 'bike'
  | 'skin'
  | 'helmet'
  | 'trail'
  | 'jacket'
  | 'dragon'
  | 'horn'
  | 'xp_card'
  | 'plate'
  | 'unlimited_petrol'
  | 'mega_bundle';

export interface BpRewardSpec {
  kind: BpRewardKind;
  title: string;
  subtitle: string;
  bonusSummary?: string[];
  coins?: number;
  diamonds?: number;
  powerupKey?: 'shield' | 'nitro' | 'magnet' | 'petrolFull' | 'extraHeart';
  powerupAmount?: number;
  bikeId?: BikeId;
  skinId?: BikeSkinId;
  helmetId?: BpHelmetId;
  trailId?: BpTrailId;
  jacketId?: BpJacketId;
  dragonSkin?: boolean;
  plateCode?: string;
  titleReward?: string;
  hornId?: 'classic-horn' | 'thunder-horn';
  bonusXp?: number;
  unlimitedPetrolHours?: number;
  isRare?: boolean;
  isMega?: boolean;
  isMythic?: boolean;
  isLimitedEdition?: boolean;
}

export interface BpLevelSpec {
  level: number; // 1..100
  tier: 'normal' | 'medium' | 'good' | 'premium';
  isMegaMilestone?: boolean;
  megaLabel?: string;
  free: BpRewardSpec;
  premium: BpRewardSpec;
}

const PREMIUM_SAFE_REWARDS: Record<number, BpRewardSpec> = {
  10: {
    kind: 'horn',
    title: 'Karachi Horn 📯',
    subtitle: 'Special Loud Bike Horn',
    hornId: 'classic-horn',
    isRare: true,
  },
  15: {
    kind: 'helmet',
    title: 'Fire Helmet 🔥',
    subtitle: 'Red Flame Helmet',
    helmetId: 'fire-helmet',
    isRare: true,
  },
  20: {
    kind: 'skin',
    title: 'Red Fire Skin',
    subtitle: 'Racing Flame Design',
    skinId: 'red-fire',
    isRare: true,
  },
  25: {
    kind: 'mega_bundle',
    title: 'GOLDEN HELMET ✨',
    subtitle: 'Golden Helmet + 500 Coins',
    bonusSummary: ['✨ Golden Helmet (Exclusive)', '🪙 +500 Coins'],
    helmetId: 'golden-helmet',
    coins: 500,
    isRare: true,
    isMega: true,
  },
  35: {
    kind: 'horn',
    title: 'Thunder Horn ⚡',
    subtitle: 'Heavy Electric Horn',
    hornId: 'thunder-horn',
    isRare: true,
  },
  40: {
    kind: 'jacket',
    title: 'Thunder Jacket ⚡',
    subtitle: 'Electric Lightning Rider Jacket',
    jacketId: 'thunder-jacket',
    isRare: true,
  },
  50: {
    kind: 'mega_bundle',
    title: 'ZX 700 SUPER BIKE 🏍️',
    subtitle: 'ZX 700 Super Bike + 1,000 Coins',
    bonusSummary: ['🏍️ ZX 700 Bike', '🪙 +1,000 Coins'],
    bikeId: 'zx-700',
    coins: 1000,
    isRare: true,
    isMega: true,
  },
  55: {
    kind: 'jacket',
    title: 'Fire Jacket 🔥',
    subtitle: 'Blazing Rider Leather Jacket',
    jacketId: 'fire-jacket',
    isRare: true,
  },
  60: {
    kind: 'helmet',
    title: 'Neon Cyber Helmet ⚡',
    subtitle: 'Exclusive Cyber Visor Helmet',
    helmetId: 'neon-cyber-helmet',
    isRare: true,
  },
  65: {
    kind: 'trail',
    title: 'Rainbow Trail 🌈',
    subtitle: '7-Color Neon Trail',
    trailId: 'rainbow-trail',
    isRare: true,
  },
  67: {
    kind: 'powerup',
    title: 'Extra Life ❤️',
    subtitle: 'Extra Heart Backup',
    powerupKey: 'extraHeart',
    powerupAmount: 1,
    isRare: true,
  },
  70: {
    kind: 'skin',
    title: 'Pakistan Flag Skin 🇵🇰',
    subtitle: 'Green & White Pride',
    skinId: 'pakistan-flag',
    isRare: true,
  },
  75: {
    kind: 'mega_bundle',
    title: 'GSX 1300 + DRAGON SKIN',
    subtitle: 'GSX 1300 + Dragon Skin + Golden Plate + 2,000 Coins',
    bonusSummary: ['🏍️ GSX 1300 Bike', '🐉 Dragon Skin', '🏆 Golden Plate · 🪙 +2,000 Coins'],
    bikeId: 'gsx-1300',
    dragonSkin: true,
    plateCode: 'GOLD-75',
    coins: 2000,
    isRare: true,
    isMega: true,
  },
  78: {
    kind: 'powerup',
    title: 'Extra Life x2 ❤️',
    subtitle: 'Double Extra Heart',
    powerupKey: 'extraHeart',
    powerupAmount: 2,
    isRare: true,
  },
  80: {
    kind: 'trail',
    title: 'Diamond Trail 💎',
    subtitle: 'Sparkling Diamond Trail',
    trailId: 'diamond-trail',
    isRare: true,
  },
  85: {
    kind: 'jacket',
    title: 'King Jacket 👑',
    subtitle: 'Royal Gold-Lined Jacket',
    jacketId: 'king-jacket',
    isRare: true,
  },
  90: {
    kind: 'unlimited_petrol',
    title: 'Unlimited Petrol 1 Day ⛽',
    subtitle: '24 Hours Full Fuel Backup (+10 Full Tanks)',
    unlimitedPetrolHours: 24,
    powerupKey: 'petrolFull',
    powerupAmount: 10,
    isRare: true,
  },
  100: {
    kind: 'mega_bundle',
    title: 'VALKYRIE - GOLDEN KING BIKE',
    subtitle: '2,500,000 Bike FREE + KING OF KARACHI Title + KING-100 Plate + 5,000 Coins',
    bonusSummary: [
      '🏍️ VALKYRIE Golden King Bike (LIMITED EDITION)',
      '👑 "KING OF KARACHI" Title',
      '✨ Golden Plate "KING-100" · 🪙 +5,000 Coins',
    ],
    bikeId: 'valkyrie',
    plateCode: 'KING-100',
    titleReward: 'KING OF KARACHI',
    coins: 5000,
    isRare: true,
    isMega: true,
    isMythic: true,
    isLimitedEdition: true,
  },
};

function buildFreeReward(lv: number): BpRewardSpec {
  // Mega Milestones (previously had +4 Diamonds -> replaced with +150 Coins, ZERO Diamonds!)
  if (lv === 25) {
    return {
      kind: 'mega_bundle',
      title: 'CX 750F BIKE 🏍️',
      subtitle: 'FREE Bike + 650 Coins',
      bonusSummary: ['🏍️ CX 750F Bike FREE', '🪙 +650 Coins'],
      bikeId: 'cx-750f',
      coins: 650,
      isRare: true,
      isMega: true,
    };
  }
  if (lv === 50) {
    return {
      kind: 'mega_bundle',
      title: 'FIRE TRAIL + 1,150 COINS',
      subtitle: 'Free RP 50 Milestone Reward',
      bonusSummary: ['🔥 Fire Trail', '🪙 +1,150 Coins'],
      trailId: 'fire-trail',
      coins: 1150,
      isRare: true,
      isMega: true,
    };
  }
  if (lv === 75) {
    return {
      kind: 'mega_bundle',
      title: '2,150 COINS + EXTRA LIFE',
      subtitle: 'Free RP 75 Milestone Reward',
      bonusSummary: ['🪙 +2,150 Coins', '❤️ Extra Life x2'],
      coins: 2150,
      powerupKey: 'extraHeart',
      powerupAmount: 2,
      isRare: true,
      isMega: true,
    };
  }
  if (lv === 100) {
    return {
      kind: 'mega_bundle',
      title: 'KING CROWN + 2,650 COINS',
      subtitle: 'Season 1 RP 100 Free Finale',
      bonusSummary: ['👑 King Crown Helmet', '🪙 +2,650 Coins'],
      helmetId: 'king-crown-helmet',
      coins: 2650,
      isRare: true,
      isMega: true,
    };
  }

  // Former Free Diamond levels (RP 5, 10, 15, 20, 30, 35, 40, 45, 55, 60, 65, 70, 80, 85, 90, 95) -> 100 Free Coins (NO Diamonds!)
  if (lv % 5 === 0) {
    return {
      kind: 'coins',
      title: '100 Coins',
      subtitle: `RP ${lv} Free Coins Bonus`,
      coins: 100,
    };
  }

  if (lv <= 24) {
    const freeCycle = lv % 6;
    return freeCycle === 1
      ? { kind: 'coins', title: '50 Coins', subtitle: 'Starter Cash', coins: 50 }
      : freeCycle === 2
        ? { kind: 'powerup', title: 'Petrol Full', subtitle: 'Full Tank Backup', powerupKey: 'petrolFull', powerupAmount: 1 }
        : freeCycle === 3
          ? { kind: 'coins', title: '100 Coins', subtitle: 'Karachi Bonus', coins: 100 }
          : freeCycle === 4
            ? { kind: 'powerup', title: 'Shield x1', subtitle: '5s Safety Shield', powerupKey: 'shield', powerupAmount: 1 }
            : freeCycle === 5
              ? { kind: 'coins', title: '50 Coins', subtitle: 'Road Coins', coins: 50 }
              : { kind: 'powerup', title: 'Nitro x1', subtitle: 'Speed Boost', powerupKey: 'nitro', powerupAmount: 1 };
  }

  if (lv <= 49) {
    const freeCycle = lv % 5;
    return freeCycle === 1
      ? { kind: 'coins', title: '200 Coins', subtitle: 'Medium Cash', coins: 200 }
      : freeCycle === 2
        ? { kind: 'powerup', title: 'Shield x1', subtitle: 'Safety Shield', powerupKey: 'shield', powerupAmount: 1 }
        : freeCycle === 3
          ? { kind: 'coins', title: '300 Coins', subtitle: 'Street Bonus', coins: 300 }
          : freeCycle === 4
            ? { kind: 'powerup', title: 'Petrol Full', subtitle: 'Full Tank', powerupKey: 'petrolFull', powerupAmount: 1 }
            : { kind: 'xp_card', title: 'Double XP Card', subtitle: '+100 Bonus RP XP', bonusXp: 100 };
  }

  if (lv <= 74) {
    const freeCycle = lv % 5;
    return freeCycle === 1
      ? { kind: 'coins', title: '500 Coins', subtitle: 'Pro Stash', coins: 500 }
      : freeCycle === 2
        ? { kind: 'powerup', title: 'Extra Life ❤️', subtitle: '4 Hearts Race Start', powerupKey: 'extraHeart', powerupAmount: 1 }
        : freeCycle === 3
          ? { kind: 'powerup', title: 'Nitro x2', subtitle: 'Double Nitro', powerupKey: 'nitro', powerupAmount: 2 }
          : freeCycle === 4
            ? { kind: 'coins', title: '500 Coins', subtitle: 'Highway Cash', coins: 500 }
            : { kind: 'powerup', title: 'Shield x2', subtitle: 'Double Shield', powerupKey: 'shield', powerupAmount: 2 };
  }

  const freeCycle = lv % 5;
  return freeCycle === 1
    ? { kind: 'coins', title: '750 Coins', subtitle: 'Elite Bonus', coins: 750 }
    : freeCycle === 2
      ? { kind: 'powerup', title: 'Extra Life ❤️', subtitle: '4 Hearts Boost', powerupKey: 'extraHeart', powerupAmount: 1 }
      : freeCycle === 3
        ? { kind: 'coins', title: '1,000 Coins', subtitle: 'Master Cash', coins: 1000 }
        : freeCycle === 4
          ? { kind: 'powerup', title: 'Shield x3', subtitle: 'Triple Shield', powerupKey: 'shield', powerupAmount: 3 }
          : { kind: 'powerup', title: 'Petrol Full x2', subtitle: '2x Full Tank', powerupKey: 'petrolFull', powerupAmount: 2 };
}

function build100SeasonLevels(): BpLevelSpec[] {
  const levels: BpLevelSpec[] = [];
  let premiumCoinIdx = 0; // 76 remaining Premium levels: 100 Coins -> 850 Coins (+10 per level, 36,100 Total)

  for (let lv = 1; lv <= MAX_BP_LEVEL; lv++) {
    const tier: BpLevelSpec['tier'] =
      lv <= 25 ? 'normal' : lv <= 50 ? 'medium' : lv <= 75 ? 'good' : 'premium';
    const isMegaMilestone = lv === 25 || lv === 50 || lv === 75 || lv === 100;
    const megaLabel =
      lv === 25
        ? 'FIRST GRAND REWARD'
        : lv === 50
          ? 'SECOND GRAND REWARD'
          : lv === 75
            ? 'THIRD GRAND REWARD'
            : lv === 100
              ? 'FINAL KING REWARD'
              : undefined;

    const free = buildFreeReward(lv);

    let premium: BpRewardSpec;
    if (PREMIUM_DIAMOND_LEVELS.has(lv)) {
      // ONLY these 6 levels give Diamonds: 50 Diamonds each = 300 Total
      premium = {
        kind: 'diamonds',
        title: '50 Diamonds 💎',
        subtitle: `RP ${lv} Premium Diamond Reward`,
        diamonds: 50,
        isRare: true,
      };
    } else if (PREMIUM_SAFE_REWARDS[lv]) {
      // 18 Safe Premium levels kept intact with ZERO Diamonds
      premium = PREMIUM_SAFE_REWARDS[lv];
    } else {
      // Remaining 76 Premium levels: 100 Coins to 850 Coins (+10 each) = 36,100 Coins Total
      const coins = 100 + premiumCoinIdx * 10;
      premiumCoinIdx += 1;
      premium = {
        kind: 'coins',
        title: `${coins.toLocaleString()} Coins`,
        subtitle: `Premium RP ${lv} Coins`,
        coins,
      };
    }

    levels.push({
      level: lv,
      tier,
      ...(isMegaMilestone ? { isMegaMilestone: true, megaLabel } : {}),
      free,
      premium,
    });
  }

  return levels;
}

export const SEASON_1_LEVELS: BpLevelSpec[] = build100SeasonLevels();

// ==================== RP MISSIONS (Daily, Weekly, Season) ====================
export type RpMissionCategory = 'daily' | 'weekly' | 'season';

export interface RpMissionSpec {
  id: string;
  category: RpMissionCategory;
  title: string;
  target: number;
  unit: string;
  xpReward: number;
}

export const RP_MISSIONS: RpMissionSpec[] = [
  // Daily
  { id: 'rp_daily_500m', category: 'daily', title: 'Ride 500m', target: 500, unit: 'm', xpReward: 50 },
  { id: 'rp_daily_10coins', category: 'daily', title: 'Collect 10 Coins', target: 10, unit: 'Coins', xpReward: 50 },
  { id: 'rp_daily_login', category: 'daily', title: 'Daily Login', target: 1, unit: 'Login', xpReward: 100 },
  // Weekly
  { id: 'rp_weekly_5games', category: 'weekly', title: 'Play 5 Games', target: 5, unit: 'Games', xpReward: 200 },
  { id: 'rp_weekly_10nearmiss', category: 'weekly', title: 'Do 10 Near Misses', target: 10, unit: 'Near Miss', xpReward: 200 },
  { id: 'rp_weekly_lvl10', category: 'weekly', title: 'Reach RP Level 10', target: 10, unit: 'RP Lvl', xpReward: 300 },
  // Season
  { id: 'rp_season_100km', category: 'season', title: 'Ride 100km', target: 100000, unit: 'm', xpReward: 500 },
  { id: 'rp_season_50kscore', category: 'season', title: 'Reach 50,000 Score', target: 50000, unit: 'Score', xpReward: 500 },
];

export interface RpMissionStatsInput {
  dailyMeters: number;
  dailyCoins: number;
  weeklyGames: number;
  weeklyNearMiss: number;
  rpLevel: number;
  totalMeters: number;
  totalScore: number;
}

export interface RpMissionWithProgress extends RpMissionSpec {
  current: number;
  completed: boolean;
  claimed: boolean;
  canClaim: boolean;
  pct: number;
}

export function getTodayBpKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekBpKey(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diffDays = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  const weekNum = Math.ceil((diffDays + start.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export interface BattlePassState {
  xp: number; // 100 XP per RP level (RP 1 = 0..99, ..., RP 100 = 9900+)
  isPremium: boolean;
  isDiamondPremium?: boolean; // True when unlocked via 200 / 400 Rare Diamonds
  mythicSuitEarlyUnlocked?: boolean; // True when Mythic Suit (RP 100) early unlocked via 500 Diamonds
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
  seasonStartedAt: number;
  lastLoginXpDate: string | null;
  cosmetics: BpCosmeticsLoadout;
  ownedHelmets: BpHelmetId[];
  ownedTrails: BpTrailId[];
  ownedJackets: BpJacketId[];
  ownedCharacterSkins: CharacterSkinId[];
  unlimitedPetrolUntil?: number;
  rpMissionDailyDate?: string;
  rpMissionDailyClaimed?: string[];
  rpMissionWeeklyKey?: string;
  rpMissionWeeklyClaimed?: string[];
  rpMissionSeasonClaimed?: string[];
}

export function evaluateRpMissions(
  bp: BattlePassState,
  stats: RpMissionStatsInput
): RpMissionWithProgress[] {
  const today = getTodayBpKey();
  const week = getWeekBpKey();

  const dailyClaimed = bp.rpMissionDailyDate === today ? (bp.rpMissionDailyClaimed ?? []) : [];
  const weeklyClaimed = bp.rpMissionWeeklyKey === week ? (bp.rpMissionWeeklyClaimed ?? []) : [];
  const seasonClaimed = bp.rpMissionSeasonClaimed ?? [];

  return RP_MISSIONS.map((m) => {
    let current = 0;
    let claimed = false;

    if (m.id === 'rp_daily_500m') {
      current = stats.dailyMeters;
      claimed = dailyClaimed.includes(m.id);
    } else if (m.id === 'rp_daily_10coins') {
      current = stats.dailyCoins;
      claimed = dailyClaimed.includes(m.id);
    } else if (m.id === 'rp_daily_login') {
      current = 1;
      claimed = dailyClaimed.includes(m.id);
    } else if (m.id === 'rp_weekly_5games') {
      current = stats.weeklyGames;
      claimed = weeklyClaimed.includes(m.id);
    } else if (m.id === 'rp_weekly_10nearmiss') {
      current = stats.weeklyNearMiss;
      claimed = weeklyClaimed.includes(m.id);
    } else if (m.id === 'rp_weekly_lvl10') {
      current = stats.rpLevel;
      claimed = weeklyClaimed.includes(m.id);
    } else if (m.id === 'rp_season_100km') {
      current = stats.totalMeters;
      claimed = seasonClaimed.includes(m.id);
    } else if (m.id === 'rp_season_50kscore') {
      current = stats.totalScore;
      claimed = seasonClaimed.includes(m.id);
    }

    const clamped = Math.min(m.target, Math.max(0, Math.floor(current)));
    const completed = clamped >= m.target;
    return {
      ...m,
      current: clamped,
      completed,
      claimed,
      canClaim: completed && !claimed,
      pct: Math.min(100, Math.round((clamped / m.target) * 100)),
    };
  });
}

// Persisted strictly in Firebase Firestore (/players/{uid})

export function getBpLevelInfo(xp: number): {
  level: number;
  xpInLevel: number;
  xpForNext: number;
  pct: number;
  isMax: boolean;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.min(MAX_BP_LEVEL, 1 + Math.floor(safeXp / XP_PER_BP_LEVEL));
  const isMax = level >= MAX_BP_LEVEL;
  const xpInLevel = isMax ? XP_PER_BP_LEVEL : safeXp % XP_PER_BP_LEVEL;
  const pct = isMax ? 100 : Math.min(100, Math.round((xpInLevel / XP_PER_BP_LEVEL) * 100));
  return {
    level,
    xpInLevel,
    xpForNext: XP_PER_BP_LEVEL,
    pct,
    isMax,
  };
}

export function getSeasonCountdown(
  seasonStartedAt: number,
  nowMs = Date.now()
): { days: number; hours: string; mins: string; secs: string; totalMsLeft: number; expired: boolean } {
  const safeStart = seasonStartedAt > 0 ? seasonStartedAt : nowMs;
  const seasonEndMs = safeStart + SEASON_DURATION_MS;
  const totalMsLeft = Math.max(0, seasonEndMs - nowMs);
  const diffSec = Math.floor(totalMsLeft / 1000);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days,
    hours: pad(hours),
    mins: pad(mins),
    secs: pad(secs),
    totalMsLeft,
    expired: nowMs >= seasonEndMs,
  };
}

export function getSeasonDaysRemaining(seasonStartedAt: number): number {
  const elapsedMs = Math.max(0, Date.now() - seasonStartedAt);
  const elapsedDays = Math.floor(elapsedMs / (24 * 60 * 60 * 1000));
  return Math.max(1, SEASON_DURATION_DAYS - elapsedDays);
}

/**
 * Automatically ends the old Royal Pass after 2 Months (60 Days) and starts a fresh Royal Pass season,
 * keeping permanent unlocked cosmetics/bikes intact while resetting RP level, Premium status, and claimed levels.
 */
export function checkAndRolloverBattlePassSeason(
  bp: BattlePassState,
  nowMs = Date.now()
): { next: BattlePassState; rolledOver: boolean } {
  const startTs = bp.seasonStartedAt && bp.seasonStartedAt > 0 ? bp.seasonStartedAt : nowMs;
  if (nowMs < startTs + SEASON_DURATION_MS) {
    return { next: bp, rolledOver: false };
  }
  const completedSeasons = Math.max(1, Math.floor((nowMs - startTs) / SEASON_DURATION_MS));
  const nextSeasonStartedAt = startTs + completedSeasons * SEASON_DURATION_MS;
  const today = getTodayBpKey();
  const week = getWeekBpKey();

  return {
    rolledOver: true,
    next: {
      ...bp,
      xp: 100,
      isPremium: false,
      isDiamondPremium: false,
      claimedFreeLevels: [],
      claimedPremiumLevels: [],
      seasonStartedAt: nextSeasonStartedAt,
      lastLoginXpDate: today,
      rpMissionDailyDate: today,
      rpMissionDailyClaimed: [],
      rpMissionWeeklyKey: week,
      rpMissionWeeklyClaimed: [],
      rpMissionSeasonClaimed: [],
    },
  };
}

export function countClaimableBpRewards(state: BattlePassState): number {
  const { level } = getBpLevelInfo(state.xp);
  let count = 0;
  for (let lv = 1; lv <= level; lv++) {
    if (!state.claimedFreeLevels.includes(lv)) count += 1;
    if (state.isPremium && !state.claimedPremiumLevels.includes(lv)) count += 1;
  }
  return count;
}

export function loadBattlePassState(): BattlePassState {
  const today = getTodayBpKey();
  const week = getWeekBpKey();
  const now = Date.now();
  return {
    xp: 100,
    isPremium: false,
    isDiamondPremium: false,
    mythicSuitEarlyUnlocked: false,
    claimedFreeLevels: [],
    claimedPremiumLevels: [],
    seasonStartedAt: now,
    lastLoginXpDate: today,
    cosmetics: {
      helmet: 'black-gold-helmet',
      trail: 'none',
      jacket: 'none',
      characterSkin: 'default',
      dragonSkin: false,
    },
    ownedHelmets: ['black-gold-helmet'],
    ownedTrails: [],
    ownedJackets: ['none'],
    ownedCharacterSkins: ['default'],
    unlimitedPetrolUntil: 0,
    rpMissionDailyDate: today,
    rpMissionDailyClaimed: [],
    rpMissionWeeklyKey: week,
    rpMissionWeeklyClaimed: [],
    rpMissionSeasonClaimed: [],
  };
}

export function saveBattlePassState(_state: BattlePassState) {
  // Persisted strictly in Firebase Firestore
}
