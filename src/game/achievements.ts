// 30 Achievements & Tiered Titles System (Persisted strictly in Firebase Firestore)

import { ProfileFrameId } from './rank';

export type TitleTier = 1 | 2 | 3 | 4 | 5;

export type AchievementId =
  // Level 1: Easy (Grey, No Glow)
  | 'new_rider'
  | 'speed_star'
  | 'night_rider'
  | 'turbo_starter'
  | 'coin_collector'
  | 'police_escaper'
  // Level 2: Medium (Light Pink, Light Glow)
  | 'risk_taker'
  | 'winner'
  | 'coin_hunter'
  | 'mission_master'
  | 'daily_king'
  | 'road_warrior'
  // Level 3: Hard (Yellow, Good Glow)
  | 'karachi_king'
  | 'century_rider'
  | 'survivor'
  | 'distance_master'
  | 'diamond_king'
  | 'legend_rider'
  // Level 4: Very Hard (Blue, Strong Glow)
  | 'ghost_rider'
  | 'death_dodger'
  | 'iron_man'
  | 'unstoppable'
  | 'saddar_don'
  | 'streak_king'
  // Level 5: Impossible (Red + Crown + Max Glow)
  | 'god_of_karachi'
  | 'immortal'
  | 'king_of_road'
  | 'never_die'
  | 'karachi_legend'
  | 'conqueror_hunter';

export type SpecialTitleId = 'weekly-king';
export type EquippedTitleId = AchievementId | SpecialTitleId;

export interface AchievementStats {
  gamesPlayed: number;
  totalWins: number;
  currentWinStreak: number;
  bestWinStreak: number;
  nightRacesPlayed: number;
  bestSingleRaceMeters: number;
  bestSingleRaceEscapes: number;
  totalMeters: number;
  totalCoins: number;
  totalDiamonds: number;
  dailyMissionsCompleted: number;
  maxSpeedKmh: number;
  totalNearMiss: number;
  policeEscapes: number;
  bestNoPetrolMeters: number;
  bestNoCrashMeters: number;
  bestNoCrashSeconds: number;
  spinWins: number;
  shopPurchases: number;
  maxStreakDays: number;
  loginStreakDays: number;
  lastLoginDateKey: string;
  maxRankScore: number;
}

export type NumericAchievementStatKey = Exclude<keyof AchievementStats, 'lastLoginDateKey'>;

export interface AchievementSpec {
  id: AchievementId;
  tier: TitleTier;
  tierName: 'Easy' | 'Medium' | 'Hard' | 'Very Hard' | 'Impossible';
  name: string;
  titleName: string;
  description: string;
  statKey: NumericAchievementStatKey;
  target: number;
  unitLabel: string;
  displayMode?: 'count' | 'km' | 'minutes';
  rewardCoins: number;
  rewardDiamonds: number;
  rewardGoldenBike?: boolean;
  rewardFrameId?: Exclude<ProfileFrameId, 'none'>;
  rewardLabel: string;
}

export const TIER_LABELS: Record<TitleTier, { name: string; badgeClass: string; barClass: string }> = {
  1: {
    name: 'Level 1 · Easy',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-600',
    barClass: 'from-slate-400 to-slate-300',
  },
  2: {
    name: 'Level 2 · Medium',
    badgeClass: 'bg-pink-950/70 text-pink-300 border-pink-400/50',
    barClass: 'from-pink-400 to-pink-300',
  },
  3: {
    name: 'Level 3 · Hard',
    badgeClass: 'bg-yellow-950/70 text-yellow-300 border-yellow-400/60',
    barClass: 'from-amber-400 to-yellow-300',
  },
  4: {
    name: 'Level 4 · Very Hard',
    badgeClass: 'bg-sky-950/75 text-sky-300 border-sky-400/65',
    barClass: 'from-blue-500 to-sky-300',
  },
  5: {
    name: 'Level 5 · Impossible',
    badgeClass: 'bg-red-950/80 text-red-400 border-red-500/75',
    barClass: 'from-red-600 via-red-500 to-amber-400',
  },
};

export const ACHIEVEMENTS: AchievementSpec[] = [
  // ==================== LEVEL 1: EASY (GREY, NO GLOW) ====================
  {
    id: 'new_rider',
    tier: 1,
    tierName: 'Easy',
    name: 'New Rider',
    titleName: 'New Rider',
    description: 'Play Your First Race',
    statKey: 'gamesPlayed',
    target: 1,
    unitLabel: 'Race',
    rewardCoins: 100,
    rewardDiamonds: 0,
    rewardLabel: '100 Coins',
  },
  {
    id: 'speed_star',
    tier: 1,
    tierName: 'Easy',
    name: 'Speed Star',
    titleName: 'Speed Star',
    description: 'Ride 1,000m in 1 Race',
    statKey: 'bestSingleRaceMeters',
    target: 1000,
    unitLabel: 'm',
    rewardCoins: 200,
    rewardDiamonds: 0,
    rewardLabel: '200 Coins',
  },
  {
    id: 'night_rider',
    tier: 1,
    tierName: 'Easy',
    name: 'Night Rider',
    titleName: 'Night Rider',
    description: 'Play 10 Races at Night',
    statKey: 'nightRacesPlayed',
    target: 10,
    unitLabel: 'Night Races',
    rewardCoins: 200,
    rewardDiamonds: 0,
    rewardLabel: '200 Coins',
  },
  {
    id: 'turbo_starter',
    tier: 1,
    tierName: 'Easy',
    name: 'Turbo Starter',
    titleName: 'Turbo Starter',
    description: 'Reach 120 KM/H Top Speed',
    statKey: 'maxSpeedKmh',
    target: 120,
    unitLabel: 'KM/H',
    rewardCoins: 150,
    rewardDiamonds: 0,
    rewardLabel: '150 Coins',
  },
  {
    id: 'coin_collector',
    tier: 1,
    tierName: 'Easy',
    name: 'Coin Collector',
    titleName: 'Coin Collector',
    description: 'Collect 1,000 Coins Total',
    statKey: 'totalCoins',
    target: 1000,
    unitLabel: 'Coins',
    rewardCoins: 150,
    rewardDiamonds: 0,
    rewardLabel: '150 Coins',
  },
  {
    id: 'police_escaper',
    tier: 1,
    tierName: 'Easy',
    name: 'Police Escaper',
    titleName: 'Police Escaper',
    description: 'Escape Police 5 Times',
    statKey: 'policeEscapes',
    target: 5,
    unitLabel: 'Escapes',
    rewardCoins: 200,
    rewardDiamonds: 0,
    rewardLabel: '200 Coins',
  },

  // ==================== LEVEL 2: MEDIUM (LIGHT PINK, LIGHT GLOW) ====================
  {
    id: 'risk_taker',
    tier: 2,
    tierName: 'Medium',
    name: 'Risk Taker',
    titleName: 'Risk Taker',
    description: 'Get 100 Near Misses Total',
    statKey: 'totalNearMiss',
    target: 100,
    unitLabel: 'Near Misses',
    rewardCoins: 500,
    rewardDiamonds: 0,
    rewardLabel: '500 Coins',
  },
  {
    id: 'winner',
    tier: 2,
    tierName: 'Medium',
    name: 'Winner',
    titleName: 'Winner',
    description: 'Win 50 Races Total',
    statKey: 'totalWins',
    target: 50,
    unitLabel: 'Wins',
    rewardCoins: 300,
    rewardDiamonds: 0,
    rewardLabel: '300 Coins',
  },
  {
    id: 'coin_hunter',
    tier: 2,
    tierName: 'Medium',
    name: 'Coin Hunter',
    titleName: 'Coin Hunter',
    description: 'Collect 10,000 Coins Total',
    statKey: 'totalCoins',
    target: 10000,
    unitLabel: 'Coins',
    rewardCoins: 500,
    rewardDiamonds: 0,
    rewardLabel: '500 Coins',
  },
  {
    id: 'mission_master',
    tier: 2,
    tierName: 'Medium',
    name: 'Mission Master',
    titleName: 'Mission Master',
    description: 'Complete 50 Daily Missions',
    statKey: 'dailyMissionsCompleted',
    target: 50,
    unitLabel: 'Missions',
    rewardCoins: 500,
    rewardDiamonds: 0,
    rewardLabel: '500 Coins',
  },
  {
    id: 'daily_king',
    tier: 2,
    tierName: 'Medium',
    name: 'Daily King',
    titleName: 'Daily King',
    description: 'Login 7 Days in a Row',
    statKey: 'maxStreakDays',
    target: 7,
    unitLabel: 'Days',
    rewardCoins: 0,
    rewardDiamonds: 100,
    rewardLabel: '100 Diamonds',
  },
  {
    id: 'road_warrior',
    tier: 2,
    tierName: 'Medium',
    name: 'Road Warrior',
    titleName: 'Road Warrior',
    description: 'Play 25 Races Total',
    statKey: 'gamesPlayed',
    target: 25,
    unitLabel: 'Races',
    rewardCoins: 300,
    rewardDiamonds: 0,
    rewardLabel: '300 Coins',
  },

  // ==================== LEVEL 3: HARD (YELLOW + GOOD GLOW) ====================
  {
    id: 'karachi_king',
    tier: 3,
    tierName: 'Hard',
    name: 'Karachi King',
    titleName: 'Karachi King',
    description: 'Play 5 Minutes Without Crashing',
    statKey: 'bestNoCrashSeconds',
    target: 300,
    unitLabel: 'min',
    displayMode: 'minutes',
    rewardCoins: 0,
    rewardDiamonds: 100,
    rewardLabel: '100 Diamonds',
  },
  {
    id: 'century_rider',
    tier: 3,
    tierName: 'Hard',
    name: 'Century Rider',
    titleName: 'Century Rider',
    description: 'Play 100 Races Total',
    statKey: 'gamesPlayed',
    target: 100,
    unitLabel: 'Races',
    rewardCoins: 500,
    rewardDiamonds: 0,
    rewardLabel: '500 Coins',
  },
  {
    id: 'survivor',
    tier: 3,
    tierName: 'Hard',
    name: 'Survivor',
    titleName: 'Survivor',
    description: 'Survive 10 Close Calls in 1 Race',
    statKey: 'bestSingleRaceEscapes',
    target: 10,
    unitLabel: 'Escapes',
    rewardCoins: 300,
    rewardDiamonds: 0,
    rewardLabel: '300 Coins',
  },
  {
    id: 'distance_master',
    tier: 3,
    tierName: 'Hard',
    name: 'Distance Master',
    titleName: 'Distance Master',
    description: 'Ride 100 KM Total',
    statKey: 'totalMeters',
    target: 100000,
    unitLabel: 'KM',
    displayMode: 'km',
    rewardCoins: 1000,
    rewardDiamonds: 0,
    rewardLabel: '1,000 Coins',
  },
  {
    id: 'diamond_king',
    tier: 3,
    tierName: 'Hard',
    name: 'Diamond King',
    titleName: 'Diamond King',
    description: 'Collect 1,000 Diamonds Total',
    statKey: 'totalDiamonds',
    target: 1000,
    unitLabel: 'Diamonds',
    rewardCoins: 0,
    rewardDiamonds: 200,
    rewardLabel: '200 Diamonds',
  },
  {
    id: 'legend_rider',
    tier: 3,
    tierName: 'Hard',
    name: 'Legend Rider',
    titleName: 'Legend Rider',
    description: 'Win 100 Races Total',
    statKey: 'totalWins',
    target: 100,
    unitLabel: 'Wins',
    rewardCoins: 0,
    rewardDiamonds: 500,
    rewardLabel: '500 Diamonds',
  },

  // ==================== LEVEL 4: VERY HARD (BLUE + STRONG GLOW) ====================
  {
    id: 'ghost_rider',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Ghost Rider',
    titleName: 'Ghost Rider',
    description: 'Play 10 Minutes Without Crashing',
    statKey: 'bestNoCrashSeconds',
    target: 600,
    unitLabel: 'min',
    displayMode: 'minutes',
    rewardCoins: 0,
    rewardDiamonds: 500,
    rewardLabel: '500 Diamonds',
  },
  {
    id: 'death_dodger',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Death Dodger',
    titleName: 'Death Dodger',
    description: 'Get 1,000 Near Misses Total',
    statKey: 'totalNearMiss',
    target: 1000,
    unitLabel: 'Near Misses',
    rewardCoins: 1000,
    rewardDiamonds: 200,
    rewardLabel: '1,000 Coins + 200 Diamonds',
  },
  {
    id: 'iron_man',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Iron Man',
    titleName: 'Iron Man',
    description: 'Play 500 Races Total',
    statKey: 'gamesPlayed',
    target: 500,
    unitLabel: 'Races',
    rewardCoins: 2000,
    rewardDiamonds: 0,
    rewardLabel: '2,000 Coins',
  },
  {
    id: 'unstoppable',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Unstoppable',
    titleName: 'Unstoppable',
    description: 'Win 20 Races in a Row',
    statKey: 'bestWinStreak',
    target: 20,
    unitLabel: 'Win Streak',
    rewardCoins: 0,
    rewardDiamonds: 500,
    rewardLabel: '500 Diamonds',
  },
  {
    id: 'saddar_don',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Saddar Don',
    titleName: 'Saddar Don',
    description: 'Ride 500 KM Total',
    statKey: 'totalMeters',
    target: 500000,
    unitLabel: 'KM',
    displayMode: 'km',
    rewardCoins: 0,
    rewardDiamonds: 1000,
    rewardLabel: '1,000 Diamonds',
  },
  {
    id: 'streak_king',
    tier: 4,
    tierName: 'Very Hard',
    name: 'Streak King',
    titleName: 'Streak King',
    description: 'Login 30 Days in a Row',
    statKey: 'maxStreakDays',
    target: 30,
    unitLabel: 'Days',
    rewardCoins: 0,
    rewardDiamonds: 500,
    rewardLabel: '500 Diamonds',
  },

  // ==================== LEVEL 5: IMPOSSIBLE (RED + CROWN + FULL GLOW) ====================
  {
    id: 'god_of_karachi',
    tier: 5,
    tierName: 'Impossible',
    name: 'God Of Karachi',
    titleName: 'God Of Karachi',
    description: 'Win 1,000 Races Total',
    statKey: 'totalWins',
    target: 1000,
    unitLabel: 'Wins',
    rewardCoins: 0,
    rewardDiamonds: 2000,
    rewardGoldenBike: true,
    rewardLabel: '2,000 Diamonds + Golden Bike',
  },
  {
    id: 'immortal',
    tier: 5,
    tierName: 'Impossible',
    name: 'Immortal',
    titleName: 'Immortal',
    description: 'Play 15 Minutes Without Crashing',
    statKey: 'bestNoCrashSeconds',
    target: 900,
    unitLabel: 'min',
    displayMode: 'minutes',
    rewardCoins: 0,
    rewardDiamonds: 1000,
    rewardFrameId: 'diamond',
    rewardLabel: '1,000 Diamonds + Special Frame',
  },
  {
    id: 'king_of_road',
    tier: 5,
    tierName: 'Impossible',
    name: 'King Of Road',
    titleName: 'King Of Road',
    description: 'Get 5,000 Near Misses Total',
    statKey: 'totalNearMiss',
    target: 5000,
    unitLabel: 'Near Misses',
    rewardCoins: 0,
    rewardDiamonds: 2000,
    rewardLabel: '2,000 Diamonds',
  },
  {
    id: 'never_die',
    tier: 5,
    tierName: 'Impossible',
    name: 'Never Die',
    titleName: 'Never Die',
    description: 'Win 50 Races in a Row',
    statKey: 'bestWinStreak',
    target: 50,
    unitLabel: 'Win Streak',
    rewardCoins: 0,
    rewardDiamonds: 2000,
    rewardFrameId: 'crown',
    rewardLabel: '2,000 Diamonds + Crown Frame',
  },
  {
    id: 'karachi_legend',
    tier: 5,
    tierName: 'Impossible',
    name: 'Karachi Legend',
    titleName: 'Karachi Legend',
    description: 'Ride 1,000 KM Total',
    statKey: 'totalMeters',
    target: 1000000,
    unitLabel: 'KM',
    displayMode: 'km',
    rewardCoins: 5000,
    rewardDiamonds: 1000,
    rewardLabel: '5,000 Coins + 1,000 Diamonds',
  },
  {
    id: 'conqueror_hunter',
    tier: 5,
    tierName: 'Impossible',
    name: 'Conqueror Hunter',
    titleName: 'Conqueror Hunter',
    description: 'Reach Conqueror Rank',
    statKey: 'maxRankScore',
    target: 150000,
    unitLabel: 'Score',
    rewardCoins: 0,
    rewardDiamonds: 1000,
    rewardLabel: '1,000 Diamonds',
  },
];

const ACHIEVEMENT_BY_ID = new Map<string, AchievementSpec>(
  ACHIEVEMENTS.map((a) => [a.id, a])
);

export function getAchievementById(id?: string | null): AchievementSpec | null {
  if (!id) return null;
  return ACHIEVEMENT_BY_ID.get(id) ?? null;
}

export function isValidAchievementId(id?: string | null): id is AchievementId {
  return Boolean(id && ACHIEVEMENT_BY_ID.has(id));
}

export function isSpecialTitleId(id?: string | null): id is SpecialTitleId {
  return id === 'weekly-king';
}

export function isValidEquippedTitleId(id?: string | null): id is EquippedTitleId {
  return isValidAchievementId(id) || isSpecialTitleId(id);
}

export interface AchievementsState {
  stats: AchievementStats;
  unlockedIds: AchievementId[];
  claimedIds: AchievementId[];
  unlockedTitles: string[];
  equippedTitleId: EquippedTitleId | null;
}

export interface AchievementProgressItem extends AchievementSpec {
  current: number;
  clamped: number;
  pct: number;
  unlocked: boolean;
  claimed: boolean;
  canClaim: boolean;
  isApplied: boolean;
  progressText: string;
}

export interface AchievementStatUpdate {
  addGamesPlayed?: number;
  addWins?: number;
  resetWinStreak?: boolean;
  addNightRaces?: number;
  singleRaceMeters?: number;
  singleRaceEscapes?: number;
  addMeters?: number;
  addCoins?: number;
  addDiamonds?: number;
  addDailyMissions?: number;
  maxSpeedKmh?: number;
  addNearMiss?: number;
  addPoliceEscapes?: number;
  noPetrolMeters?: number;
  noCrashMeters?: number;
  noCrashSeconds?: number;
  addSpinWins?: number;
  addShopPurchases?: number;
  streakDays?: number;
  rankScore?: number;
}

const DEFAULT_STATS: AchievementStats = {
  gamesPlayed: 0,
  totalWins: 0,
  currentWinStreak: 0,
  bestWinStreak: 0,
  nightRacesPlayed: 0,
  bestSingleRaceMeters: 0,
  bestSingleRaceEscapes: 0,
  totalMeters: 0,
  totalCoins: 0,
  totalDiamonds: 0,
  dailyMissionsCompleted: 0,
  maxSpeedKmh: 0,
  totalNearMiss: 0,
  policeEscapes: 0,
  bestNoPetrolMeters: 0,
  bestNoCrashMeters: 0,
  bestNoCrashSeconds: 0,
  spinWins: 0,
  shopPurchases: 0,
  maxStreakDays: 0,
  loginStreakDays: 0,
  lastLoginDateKey: '',
  maxRankScore: 0,
};

export function getTodayAchievementDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayAchievementDateKey(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getTodayAchievementDateKey(d);
}

/**
 * Updates consecutive daily login count (supports 7-day Daily King and 30-day Streak King).
 */
export function recordDailyLoginForAchievements(
  prev: AchievementsState
): { next: AchievementsState; newlyUnlocked: AchievementSpec[] } {
  const todayKey = getTodayAchievementDateKey();
  if (prev.stats.lastLoginDateKey === todayKey) {
    return { next: prev, newlyUnlocked: [] };
  }
  const yesterdayKey = getYesterdayAchievementDateKey();
  const nextLoginStreak =
    prev.stats.lastLoginDateKey === yesterdayKey
      ? Math.max(1, prev.stats.loginStreakDays + 1)
      : 1;
  const nextMaxStreak = Math.max(prev.stats.maxStreakDays, nextLoginStreak);

  const nextStats: AchievementStats = {
    ...prev.stats,
    loginStreakDays: nextLoginStreak,
    lastLoginDateKey: todayKey,
    maxStreakDays: nextMaxStreak,
  };

  return evaluateAchievementUnlocks(prev, nextStats);
}

export function loadAchievementsState(seed?: {
  totalCoins?: number;
  totalDiamonds?: number;
  totalWins?: number;
  gamesPlayed?: number;
  streakDays?: number;
  rankScore?: number;
}): AchievementsState {
  const initialStats: AchievementStats = {
    ...DEFAULT_STATS,
    gamesPlayed: Math.max(0, Math.floor(seed?.gamesPlayed ?? 0)),
    totalWins: Math.max(0, Math.floor(seed?.totalWins ?? 0)),
    totalCoins: Math.max(0, Math.floor(seed?.totalCoins ?? 0)),
    totalDiamonds: Math.max(0, Math.floor(seed?.totalDiamonds ?? 0)),
    maxStreakDays: Math.max(0, Math.floor(seed?.streakDays ?? 0)),
    maxRankScore: Math.max(0, Math.floor(seed?.rankScore ?? 0)),
  };
  const unlockedIds: AchievementId[] = ACHIEVEMENTS.filter(
    (a) => initialStats[a.statKey] >= a.target
  ).map((a) => a.id);
  const unlockedTitles = ACHIEVEMENTS.filter((a) => unlockedIds.includes(a.id)).map(
    (a) => a.titleName
  );
  return {
    stats: initialStats,
    unlockedIds,
    claimedIds: [],
    unlockedTitles,
    equippedTitleId: null,
  };
}

export function sanitizeHydratedAchievementsState(
  raw: Partial<AchievementsState> | null | undefined,
  fallbacks?: {
    totalGames?: number;
    totalWins?: number;
    totalDistance?: number;
    totalCoins?: number;
    totalDiamonds?: number;
    rankScore?: number;
    dailyMissionsCompleted?: number;
    streakDays?: number;
  }
): AchievementsState {
  const rawStats = (raw?.stats ?? {}) as Partial<AchievementStats>;
  const mergedStats: AchievementStats = {
    gamesPlayed: Math.max(
      Math.floor(rawStats.gamesPlayed ?? 0),
      Math.floor(fallbacks?.totalGames ?? 0)
    ),
    totalWins: Math.max(
      Math.floor(rawStats.totalWins ?? 0),
      Math.floor(fallbacks?.totalWins ?? 0)
    ),
    currentWinStreak: Math.max(0, Math.floor(rawStats.currentWinStreak ?? 0)),
    bestWinStreak: Math.max(0, Math.floor(rawStats.bestWinStreak ?? 0)),
    nightRacesPlayed: Math.max(0, Math.floor(rawStats.nightRacesPlayed ?? 0)),
    bestSingleRaceMeters: Math.max(0, Math.floor(rawStats.bestSingleRaceMeters ?? 0)),
    bestSingleRaceEscapes: Math.max(0, Math.floor(rawStats.bestSingleRaceEscapes ?? 0)),
    totalMeters: Math.max(
      Math.floor(rawStats.totalMeters ?? 0),
      Math.floor(fallbacks?.totalDistance ?? 0)
    ),
    totalCoins: Math.max(
      Math.floor(rawStats.totalCoins ?? 0),
      Math.floor(fallbacks?.totalCoins ?? 0)
    ),
    totalDiamonds: Math.max(
      Math.floor(rawStats.totalDiamonds ?? 0),
      Math.floor(fallbacks?.totalDiamonds ?? 0)
    ),
    dailyMissionsCompleted: Math.max(
      Math.floor(rawStats.dailyMissionsCompleted ?? 0),
      Math.floor(fallbacks?.dailyMissionsCompleted ?? 0)
    ),
    maxSpeedKmh: Math.max(0, Math.floor(rawStats.maxSpeedKmh ?? 0)),
    totalNearMiss: Math.max(0, Math.floor(rawStats.totalNearMiss ?? 0)),
    policeEscapes: Math.max(0, Math.floor(rawStats.policeEscapes ?? 0)),
    bestNoPetrolMeters: Math.max(0, Math.floor(rawStats.bestNoPetrolMeters ?? 0)),
    bestNoCrashMeters: Math.max(0, Math.floor(rawStats.bestNoCrashMeters ?? 0)),
    bestNoCrashSeconds: Math.max(0, Math.floor(rawStats.bestNoCrashSeconds ?? 0)),
    spinWins: Math.max(0, Math.floor(rawStats.spinWins ?? 0)),
    shopPurchases: Math.max(0, Math.floor(rawStats.shopPurchases ?? 0)),
    maxStreakDays: Math.max(
      Math.floor(rawStats.maxStreakDays ?? 0),
      Math.floor(rawStats.loginStreakDays ?? 0),
      Math.floor(fallbacks?.streakDays ?? 0)
    ),
    loginStreakDays: Math.max(0, Math.floor(rawStats.loginStreakDays ?? 0)),
    lastLoginDateKey:
      typeof rawStats.lastLoginDateKey === 'string' ? rawStats.lastLoginDateKey.slice(0, 20) : '',
    maxRankScore: Math.max(
      Math.floor(rawStats.maxRankScore ?? 0),
      Math.floor(fallbacks?.rankScore ?? 0)
    ),
  };

  const validUnlocked = new Set<AchievementId>(
    (Array.isArray(raw?.unlockedIds) ? raw.unlockedIds : []).filter((id): id is AchievementId =>
      isValidAchievementId(id)
    )
  );
  for (const spec of ACHIEVEMENTS) {
    if (mergedStats[spec.statKey] >= spec.target) {
      validUnlocked.add(spec.id);
    }
  }

  const validClaimed = Array.from(
    new Set(
      (Array.isArray(raw?.claimedIds) ? raw.claimedIds : []).filter((id): id is AchievementId =>
        isValidAchievementId(id)
      )
    )
  );

  const unlockedList = Array.from(validUnlocked);
  const unlockedTitles = Array.from(
    new Set([
      ...(Array.isArray(raw?.unlockedTitles)
        ? raw.unlockedTitles.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : []),
      ...unlockedList
        .map((id) => getAchievementById(id)?.titleName)
        .filter((t): t is string => Boolean(t)),
    ])
  );

  const rawEquipped = raw?.equippedTitleId;
  const safeEquippedTitleId: EquippedTitleId | null =
    isValidAchievementId(rawEquipped) && validUnlocked.has(rawEquipped)
      ? rawEquipped
      : isSpecialTitleId(rawEquipped) && unlockedTitles.includes('Weekly King')
        ? rawEquipped
        : null;

  return {
    stats: mergedStats,
    unlockedIds: unlockedList,
    claimedIds: validClaimed,
    unlockedTitles,
    equippedTitleId: safeEquippedTitleId,
  };
}

export function saveAchievementsState(_state: AchievementsState) {
  // Persisted strictly in Firebase Firestore
}

function evaluateAchievementUnlocks(
  prev: AchievementsState,
  nextStats: AchievementStats
): { next: AchievementsState; newlyUnlocked: AchievementSpec[] } {
  const nextUnlocked = [...prev.unlockedIds];
  const nextTitles = [...prev.unlockedTitles];
  const newlyUnlocked: AchievementSpec[] = [];

  for (const spec of ACHIEVEMENTS) {
    if (!nextUnlocked.includes(spec.id) && nextStats[spec.statKey] >= spec.target) {
      nextUnlocked.push(spec.id);
      if (!nextTitles.includes(spec.titleName)) {
        nextTitles.push(spec.titleName);
      }
      newlyUnlocked.push(spec);
    }
  }

  return {
    next: {
      ...prev,
      stats: nextStats,
      unlockedIds: nextUnlocked,
      unlockedTitles: nextTitles,
    },
    newlyUnlocked,
  };
}

/**
 * Applies stat increments/peaks and returns the updated state plus any newly unlocked achievements.
 */
export function applyAchievementUpdate(
  prev: AchievementsState,
  update: AchievementStatUpdate
): { next: AchievementsState; newlyUnlocked: AchievementSpec[] } {
  const s = prev.stats;
  const addedWins = Math.max(0, Math.floor(update.addWins ?? 0));
  const nextWinStreak = update.resetWinStreak
    ? 0
    : addedWins > 0
      ? s.currentWinStreak + addedWins
      : s.currentWinStreak;
  const nextBestWinStreak = Math.max(s.bestWinStreak, nextWinStreak);

  const nextStats: AchievementStats = {
    gamesPlayed: s.gamesPlayed + Math.max(0, Math.floor(update.addGamesPlayed ?? 0)),
    totalWins: s.totalWins + addedWins,
    currentWinStreak: nextWinStreak,
    bestWinStreak: nextBestWinStreak,
    nightRacesPlayed: s.nightRacesPlayed + Math.max(0, Math.floor(update.addNightRaces ?? 0)),
    bestSingleRaceMeters: Math.max(
      s.bestSingleRaceMeters,
      Math.floor(update.singleRaceMeters ?? 0)
    ),
    bestSingleRaceEscapes: Math.max(
      s.bestSingleRaceEscapes,
      Math.floor(update.singleRaceEscapes ?? 0)
    ),
    totalMeters: s.totalMeters + Math.max(0, Math.floor(update.addMeters ?? 0)),
    totalCoins: s.totalCoins + Math.max(0, Math.floor(update.addCoins ?? 0)),
    totalDiamonds: s.totalDiamonds + Math.max(0, Math.floor(update.addDiamonds ?? 0)),
    dailyMissionsCompleted:
      s.dailyMissionsCompleted + Math.max(0, Math.floor(update.addDailyMissions ?? 0)),
    maxSpeedKmh: Math.max(s.maxSpeedKmh, Math.floor(update.maxSpeedKmh ?? 0)),
    totalNearMiss: s.totalNearMiss + Math.max(0, Math.floor(update.addNearMiss ?? 0)),
    policeEscapes: s.policeEscapes + Math.max(0, Math.floor(update.addPoliceEscapes ?? 0)),
    bestNoPetrolMeters: Math.max(s.bestNoPetrolMeters, Math.floor(update.noPetrolMeters ?? 0)),
    bestNoCrashMeters: Math.max(s.bestNoCrashMeters, Math.floor(update.noCrashMeters ?? 0)),
    bestNoCrashSeconds: Math.max(s.bestNoCrashSeconds, Math.floor(update.noCrashSeconds ?? 0)),
    spinWins: s.spinWins + Math.max(0, Math.floor(update.addSpinWins ?? 0)),
    shopPurchases: s.shopPurchases + Math.max(0, Math.floor(update.addShopPurchases ?? 0)),
    maxStreakDays: Math.max(s.maxStreakDays, Math.floor(update.streakDays ?? 0)),
    loginStreakDays: s.loginStreakDays,
    lastLoginDateKey: s.lastLoginDateKey,
    maxRankScore: Math.max(s.maxRankScore, Math.floor(update.rankScore ?? 0)),
  };

  const unchanged = (Object.keys(nextStats) as (keyof AchievementStats)[]).every(
    (k) => nextStats[k] === s[k]
  );
  if (unchanged) {
    return { next: prev, newlyUnlocked: [] };
  }

  return evaluateAchievementUnlocks(prev, nextStats);
}

export function formatAchievementProgressText(spec: AchievementSpec, clampedValue: number): string {
  if (spec.displayMode === 'minutes') {
    const mins = Math.floor(clampedValue / 60);
    const secs = clampedValue % 60;
    const targetMins = Math.round(spec.target / 60);
    const currentFormatted =
      clampedValue >= spec.target
        ? `${targetMins}m 00s`
        : `${mins}m ${String(secs).padStart(2, '0')}s`;
    return `${currentFormatted} / ${targetMins} min`;
  }
  if (spec.displayMode === 'km') {
    const kmCur = clampedValue / 1000;
    const kmTarget = Math.round(spec.target / 1000);
    const formattedCur =
      clampedValue >= spec.target
        ? kmTarget.toLocaleString()
        : kmCur >= 10
          ? kmCur.toFixed(1)
          : kmCur.toFixed(2);
    return `${formattedCur} / ${kmTarget.toLocaleString()} KM`;
  }
  return `${clampedValue.toLocaleString()} / ${spec.target.toLocaleString()} ${spec.unitLabel}`;
}

export function getAchievementsWithProgress(state: AchievementsState): AchievementProgressItem[] {
  return ACHIEVEMENTS.map((spec) => {
    const current = state.stats[spec.statKey] ?? 0;
    const clamped = Math.min(spec.target, current);
    const unlocked = state.unlockedIds.includes(spec.id) || current >= spec.target;
    const claimed = state.claimedIds.includes(spec.id);
    const pct = unlocked ? 100 : Math.min(100, Math.round((clamped / spec.target) * 100));
    const displayClamped = unlocked ? spec.target : clamped;
    return {
      ...spec,
      current,
      clamped: displayClamped,
      pct,
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
      isApplied: unlocked && state.equippedTitleId === spec.id,
      progressText: formatAchievementProgressText(spec, displayClamped),
    };
  });
}

export function countUnclaimedAchievements(state: AchievementsState): number {
  return getAchievementsWithProgress(state).filter((item) => item.canClaim).length;
}
