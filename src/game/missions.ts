// Step 8: Daily Missions (3 fresh missions at midnight 12:00 AM), Weekly Missions (Bara Inam) & Firebase Cloud State

import { getLocalDateKey, getYesterdayDateKey } from './rewards';

export type DailyMissionMetric = 'coins' | 'near_miss' | 'no_crash_meters';

export interface DailyMissionTemplate {
  id: string;
  metric: DailyMissionMetric;
  title: string;
  hudLabel: string;
  unit?: string;
  target: number;
  rewardCoins: number;
  rewardShield?: number;
  rewardNitro?: number;
  rewardLabel: string;
}

export interface DailyMissionWithProgress extends DailyMissionTemplate {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export type WeeklyMissionId = 'streak_7' | 'total_5000';

export interface WeeklyMissionDef {
  id: WeeklyMissionId;
  title: string;
  progressLabel: string;
  target: number;
  rewardCoins: number;
  unlockGoldenBike?: boolean;
  unlockSuperBikeSkin?: boolean;
  rewardLabel: string;
}

export interface WeeklyMissionWithProgress extends WeeklyMissionDef {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface MissionsState {
  firstDateKey: string; // Anchors Day 0 so first day always shows the signature 3 missions
  dailyDateKey: string; // Current local YYYY-MM-DD (resets every midnight 12:00 AM)
  dailyProgress: {
    coins: number;
    near_miss: number;
    no_crash_meters: number;
  };
  dailyClaimed: Record<string, boolean>;
  // Weekly / Long-term Bara Inam tracking
  weeklyPlayStreak: number; // Consecutive days played (1..7)
  lastPlayedDateKey: string | null;
  totalCoinsEarned: number; // Cumulative coins collected for 5000 Coins Weekly Mission
  weeklyClaimed: Record<WeeklyMissionId, boolean>;
  superBikeSkinUnlocked: boolean;
  superBikeSkinEquipped: boolean;
}

// 3 Daily Mission rotations — Rotation 0 is the exact requested launch set; refreshes automatically at 12:00 AM midnight!
const DAILY_MISSION_ROTATIONS: DailyMissionTemplate[][] = [
  [
    {
      id: 'd0_coins',
      metric: 'coins',
      title: 'Collect 100 Coins',
      hudLabel: 'Coins',
      target: 100,
      rewardCoins: 200,
      rewardLabel: '200 Coins',
    },
    {
      id: 'd0_nearmiss',
      metric: 'near_miss',
      title: 'Do 5 Near Misses',
      hudLabel: 'Near Miss',
      target: 5,
      rewardCoins: 300,
      rewardShield: 1,
      rewardLabel: '300 Coins + 1 Shield',
    },
    {
      id: 'd0_safe',
      metric: 'no_crash_meters',
      title: 'Ride 1000m Without Crashing',
      hudLabel: 'Safe Run',
      unit: 'm',
      target: 1000,
      rewardCoins: 500,
      rewardNitro: 1,
      rewardLabel: '500 Coins + 1 Nitro',
    },
  ],
  [
    {
      id: 'd1_coins',
      metric: 'coins',
      title: 'Collect 120 Coins',
      hudLabel: 'Coins',
      target: 120,
      rewardCoins: 250,
      rewardLabel: '250 Coins',
    },
    {
      id: 'd1_nearmiss',
      metric: 'near_miss',
      title: 'Do 7 Near Misses',
      hudLabel: 'Near Miss',
      target: 7,
      rewardCoins: 350,
      rewardShield: 1,
      rewardLabel: '350 Coins + 1 Shield',
    },
    {
      id: 'd1_safe',
      metric: 'no_crash_meters',
      title: 'Ride 1200m Without Crashing',
      hudLabel: 'Safe Run',
      unit: 'm',
      target: 1200,
      rewardCoins: 550,
      rewardNitro: 1,
      rewardLabel: '550 Coins + 1 Nitro',
    },
  ],
  [
    {
      id: 'd2_coins',
      metric: 'coins',
      title: 'Collect 150 Coins',
      hudLabel: 'Coins',
      target: 150,
      rewardCoins: 300,
      rewardLabel: '300 Coins',
    },
    {
      id: 'd2_nearmiss',
      metric: 'near_miss',
      title: 'Do 6 Near Misses',
      hudLabel: 'Near Miss',
      target: 6,
      rewardCoins: 320,
      rewardShield: 1,
      rewardLabel: '320 Coins + 1 Shield',
    },
    {
      id: 'd2_safe',
      metric: 'no_crash_meters',
      title: 'Ride 1500m Without Crashing',
      hudLabel: 'Safe Run',
      unit: 'm',
      target: 1500,
      rewardCoins: 600,
      rewardNitro: 1,
      rewardLabel: '600 Coins + 1 Nitro',
    },
  ],
];

export const WEEKLY_MISSIONS: WeeklyMissionDef[] = [
  {
    id: 'streak_7',
    title: 'Play 7 Days in a Row',
    progressLabel: 'Days',
    target: 7,
    rewardCoins: 2000,
    unlockGoldenBike: true,
    rewardLabel: '2000 Coins + Golden Bike Unlock',
  },
  {
    id: 'total_5000',
    title: 'Collect 5000 Total Coins',
    progressLabel: 'Coins',
    target: 5000,
    rewardCoins: 0,
    unlockSuperBikeSkin: true,
    rewardLabel: 'Super Bike Skin',
  },
];

// Persisted strictly in Firebase Firestore (/players/{uid}.missionsState)

function parseDateKeyToDayNumber(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
}

export function getRotationIndex(firstDateKey: string, currentDateKey: string): number {
  const diff = Math.max(0, parseDateKeyToDayNumber(currentDateKey) - parseDateKeyToDayNumber(firstDateKey));
  return diff % DAILY_MISSION_ROTATIONS.length;
}

export function createFreshMissionsState(now = new Date()): MissionsState {
  const todayKey = getLocalDateKey(now);
  return {
    firstDateKey: todayKey,
    dailyDateKey: todayKey,
    dailyProgress: {
      coins: 0,
      near_miss: 0,
      no_crash_meters: 0,
    },
    dailyClaimed: {},
    weeklyPlayStreak: 1,
    lastPlayedDateKey: todayKey,
    totalCoinsEarned: 0,
    weeklyClaimed: {
      streak_7: false,
      total_5000: false,
    },
    superBikeSkinUnlocked: false,
    superBikeSkinEquipped: false,
  };
}

/**
 * Ensures daily missions reset at 12:00 AM midnight local time
 * and updates the consecutive daily play streak cleanly.
 */
export function syncMissionsWithToday(state: MissionsState, now = new Date()): MissionsState {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getYesterdayDateKey(now);

  let next = state;
  let changed = false;

  // Midnight 12:00 AM daily reset
  if (state.dailyDateKey !== todayKey) {
    next = {
      ...next,
      dailyDateKey: todayKey,
      dailyProgress: {
        coins: 0,
        near_miss: 0,
        no_crash_meters: 0,
      },
      dailyClaimed: {},
    };
    changed = true;
  }

  // Consecutive days played tracking for "7 Din Lagatar Khelo"
  if (state.lastPlayedDateKey !== todayKey) {
    const nextStreak =
      state.lastPlayedDateKey === yesterdayKey
        ? Math.min(7, Math.max(1, state.weeklyPlayStreak) + 1)
        : 1;
    next = {
      ...next,
      weeklyPlayStreak: nextStreak,
      lastPlayedDateKey: todayKey,
    };
    changed = true;
  }

  return changed ? next : state;
}

export function loadMissionsState(initialWalletCoins = 0): MissionsState {
  const now = new Date();
  const fresh = createFreshMissionsState(now);
  fresh.totalCoinsEarned = Math.max(0, Math.floor(initialWalletCoins));
  return fresh;
}

export function saveMissionsState(_state: MissionsState) {
  // Persisted strictly in Firebase Firestore
}

export function getActiveDailyMissions(state: MissionsState): DailyMissionWithProgress[] {
  const rotIdx = getRotationIndex(state.firstDateKey, state.dailyDateKey);
  const templates = DAILY_MISSION_ROTATIONS[rotIdx] ?? DAILY_MISSION_ROTATIONS[0];
  return templates.map((tpl) => {
    const rawProgress = state.dailyProgress[tpl.metric] ?? 0;
    const progress = Math.min(tpl.target, rawProgress);
    const completed = rawProgress >= tpl.target;
    const claimed = Boolean(state.dailyClaimed[tpl.id]);
    return {
      ...tpl,
      progress,
      completed,
      claimed,
    };
  });
}

export function getWeeklyMissionsWithStatus(state: MissionsState): WeeklyMissionWithProgress[] {
  return WEEKLY_MISSIONS.map((def) => {
    const rawProgress =
      def.id === 'streak_7' ? state.weeklyPlayStreak : state.totalCoinsEarned;
    const progress = Math.min(def.target, rawProgress);
    const completed = rawProgress >= def.target;
    const claimed = Boolean(state.weeklyClaimed[def.id]);
    return {
      ...def,
      progress,
      completed,
      claimed,
    };
  });
}

export function countClaimableMissions(state: MissionsState): number {
  const dailyReady = getActiveDailyMissions(state).filter((m) => m.completed && !m.claimed).length;
  const weeklyReady = getWeeklyMissionsWithStatus(state).filter(
    (m) => m.completed && !m.claimed
  ).length;
  return dailyReady + weeklyReady;
}

export function getMsUntilLocalMidnight(now = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function formatMidnightCountdown(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}
