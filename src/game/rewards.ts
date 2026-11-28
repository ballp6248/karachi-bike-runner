// Step 7: Persistent Coins Wallet, 7-Day Daily Reward Streak, 8-Slice Spin Wheel & Bonus Power-Ups

import { BikeId, normalizeBikeId } from './config';

export interface BonusInventory {
  shield: number;
  magnet: number;
  nitro: number;
  petrolFull: number;
  extraHeart: number;
}

export interface RewardsState {
  walletCoins: number;
  diamonds: number; // Rare Premium Currency (Daily +2, Mission +5, Season 100 total)
  ownedBikes: BikeId[];
  superBikeTrialRuns: number;
  bonusInventory: BonusInventory;
  dailyStreakDay: number; // 0..7 (last claimed day)
  lastDailyClaimDate: string | null; // local YYYY-MM-DD
  lastFreeSpinAt: number; // Unix timestamp ms (0 = never spun)
}

export interface DailyRewardSpec {
  day: number;
  coins: number;
  bonusShield?: number;
  bonusNitro?: number;
  superBikeTrial?: number;
  shortReward: string;
  fullLabel: string;
}

export const DAILY_REWARDS: DailyRewardSpec[] = [
  {
    day: 1,
    coins: 100,
    shortReward: '100 Coins',
    fullLabel: '100 Coins',
  },
  {
    day: 2,
    coins: 200,
    shortReward: '200 Coins',
    fullLabel: '200 Coins',
  },
  {
    day: 3,
    coins: 300,
    bonusShield: 1,
    shortReward: '300 + Shield',
    fullLabel: '300 Coins + 1 Shield',
  },
  {
    day: 4,
    coins: 400,
    shortReward: '400 Coins',
    fullLabel: '400 Coins',
  },
  {
    day: 5,
    coins: 500,
    bonusNitro: 1,
    shortReward: '500 + Nitro',
    fullLabel: '500 Coins + 1 Nitro',
  },
  {
    day: 6,
    coins: 600,
    shortReward: '600 Coins',
    fullLabel: '600 Coins',
  },
  {
    day: 7,
    coins: 1000,
    superBikeTrial: 3,
    shortReward: '1000 + VALKYRIE Gold Try',
    fullLabel: '1000 Coins + VALKYRIE Golden King Unlock Try',
  },
];

export type SpinPrizeKind =
  | 'coins_100'
  | 'diamonds_5'
  | 'nitro'
  | 'magnet'
  | 'petrol'
  | 'coins_5000'
  | 'diamonds_10'
  | 'jackpot_500_diamonds';

export interface SpinSegment {
  id: SpinPrizeKind;
  label: string;
  subLabel?: string;
  winText: string;
  color: string;
  accentColor: string;
  textColor: string;
  coins?: number;
  diamonds?: number;
  weight: number; // Out of 10,000 for exact 0.01% probability precision
  visualArcDeg: number; // Visual slice angle in degrees (total = 360°; Jackpot is smallest!)
  isJackpot?: boolean;
}

/**
 * NEW 8-SLICE SPIN WHEEL (Total weight = 10,000):
 * - JACKPOT 500 Diamonds: 2 / 10,000 = 0.02% (1 in 5,000 — smallest sliver on wheel!)
 * - 5000 Coins:          20 / 10,000 = 0.20% (1 in 500)
 * - 10 Diamonds:        100 / 10,000 = 1.00% (1 in 100)
 * - 5 Diamonds:         200 / 10,000 = 2.00% (1 in 50)
 * - Common (100 Coins, Nitro, Magnet, Petrol Full): 96.78% combined
 */
export const SPIN_SEGMENTS: SpinSegment[] = [
  {
    id: 'coins_100',
    label: '100',
    subLabel: 'COINS',
    winText: '100 Coins 🪙',
    color: '#16A34A',
    accentColor: '#15803D',
    textColor: '#FFFFFF',
    coins: 100,
    weight: 2500,
    visualArcDeg: 58,
  },
  {
    id: 'diamonds_5',
    label: '5 💎',
    subLabel: 'DIAMONDS',
    winText: '5 Rare Diamonds 💎',
    color: '#0EA5E9',
    accentColor: '#0369A1',
    textColor: '#FFFFFF',
    diamonds: 5,
    weight: 200, // 2.0% (1 in 50)
    visualArcDeg: 36,
  },
  {
    id: 'nitro',
    label: 'NITRO 🔥',
    subLabel: 'BOOST',
    winText: '1 Rocket Nitro 🔥',
    color: '#DC2626',
    accentColor: '#991B1B',
    textColor: '#FFFFFF',
    weight: 2400,
    visualArcDeg: 58,
  },
  {
    id: 'magnet',
    label: 'MAGNET 🧲',
    subLabel: 'POWER',
    winText: '1 Coin Magnet 🧲',
    color: '#2563EB',
    accentColor: '#1E40AF',
    textColor: '#FFFFFF',
    weight: 2400,
    visualArcDeg: 58,
  },
  {
    id: 'petrol',
    label: 'PETROL ⛽',
    subLabel: 'FULL',
    winText: 'Petrol Full Tank ⛽',
    color: '#0D9488',
    accentColor: '#115E59',
    textColor: '#FFFFFF',
    weight: 2378,
    visualArcDeg: 58,
  },
  {
    id: 'coins_5000',
    label: '5000 🪙',
    subLabel: 'COINS',
    winText: '5,000 Coins 🪙',
    color: '#9333EA',
    accentColor: '#6B21A8',
    textColor: '#FEF08A',
    coins: 5000,
    weight: 20, // 0.2% (1 in 500)
    visualArcDeg: 36,
  },
  {
    id: 'diamonds_10',
    label: '10 💎',
    subLabel: 'DIAMONDS',
    winText: '10 Rare Diamonds 💎',
    color: '#4F46E5',
    accentColor: '#312E81',
    textColor: '#E0F2FE',
    diamonds: 10,
    weight: 100, // 1.0% (1 in 100)
    visualArcDeg: 34,
  },
  {
    id: 'jackpot_500_diamonds',
    label: '500 💎',
    subLabel: 'JACKPOT',
    winText: '🎉 JACKPOT! YOU WON 500 DIAMONDS! 🎉',
    color: '#FACC15',
    accentColor: '#B45309',
    textColor: '#451A03',
    diamonds: 500,
    weight: 2, // 0.02% (1 in 5,000 — ultra rare!)
    visualArcDeg: 22, // Smallest sliver on the entire wheel!
    isJackpot: true,
  },
];

export const FREE_SPIN_COOLDOWN_MS = 4 * 60 * 60 * 1000; // Free Spin every 4 Hours
export const PAID_SPIN_COST = 500; // 500 Coins
export const SPIN_DIAMOND_COST = 20; // 20 Rare Diamonds
export const DAILY_REWARD_DIAMONDS = 2; // Daily Reward = 2 Rare Diamonds (max 4)
export const MISSION_REWARD_DIAMONDS = 4; // Mission Reward = max 4 Rare Diamonds

export function createDefaultRewardsState(): RewardsState {
  return {
    walletCoins: 0,
    diamonds: 15,
    ownedBikes: ['fzn-turbo'],
    superBikeTrialRuns: 0,
    bonusInventory: {
      shield: 0,
      magnet: 0,
      nitro: 0,
      petrolFull: 0,
      extraHeart: 0,
    },
    dailyStreakDay: 0,
    lastDailyClaimDate: null,
    lastFreeSpinAt: 0,
  };
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now = new Date()): string {
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getLocalDateKey(yest);
}

export function loadRewardsState(): RewardsState {
  return createDefaultRewardsState();
}

export function saveRewardsState(_state: RewardsState) {
  // Persisted strictly in Firebase Firestore
}

export interface DailyRewardStatus {
  canClaimToday: boolean;
  activeDay: number; // 1..7 (either today's claimable day, or the day just claimed today)
  streakMissed: boolean;
  todayKey: string;
}

export function getDailyRewardStatus(state: RewardsState, now = new Date()): DailyRewardStatus {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getYesterdayDateKey(now);

  if (state.lastDailyClaimDate === todayKey) {
    return {
      canClaimToday: false,
      activeDay: Math.max(1, Math.min(7, state.dailyStreakDay || 1)),
      streakMissed: false,
      todayKey,
    };
  }

  if (state.lastDailyClaimDate === yesterdayKey && state.dailyStreakDay >= 1) {
    const nextDay = (state.dailyStreakDay % 7) + 1;
    return {
      canClaimToday: true,
      activeDay: nextDay,
      streakMissed: false,
      todayKey,
    };
  }

  // First time ever OR player missed at least 1 day -> resets to Day 1
  return {
    canClaimToday: true,
    activeDay: 1,
    streakMissed: Boolean(state.lastDailyClaimDate),
    todayKey,
  };
}

export function getFreeSpinStatus(state: RewardsState, nowMs = Date.now()) {
  const elapsed = nowMs - state.lastFreeSpinAt;
  const remainingMs = Math.max(0, FREE_SPIN_COOLDOWN_MS - elapsed);
  const isFreeReady = state.lastFreeSpinAt === 0 || remainingMs <= 0;
  return { isFreeReady, remainingMs };
}

export function formatSpinCountdown(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function pickWeightedSpinIndex(): number {
  const total = SPIN_SEGMENTS.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
    r -= SPIN_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}
