// Weekly Tournament System (Monday 00:00 UTC -> Sunday 24:00 UTC · 100% Firebase Firestore)
import {
  Timestamp,
  Unsubscribe,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ProfileFrameId, normalizeProfileFrameId } from './rank';

export const WEEKLY_KING_FRAME_ID: Exclude<ProfileFrameId, 'none'> = 'weekly-king';
export const WEEKLY_KING_TITLE_ID = 'weekly-king';
export const WEEKLY_KING_TITLE_NAME = 'Weekly King';

export interface TournamentRewardTier {
  id: 'first' | 'second' | 'third' | 'top10' | 'top50';
  minRank: number;
  maxRank: number;
  positionLabel: string;
  targetScore: number;
  diamonds: number;
  coins: number;
  grantsWeeklyKingFrame: boolean;
  grantsWeeklyKingTitle: boolean;
  rewardLabel: string;
  shortRewardLabel: string;
}

export const TOURNAMENT_TIERS: TournamentRewardTier[] = [
  {
    id: 'first',
    minRank: 1,
    maxRank: 1,
    positionLabel: '1st Place',
    targetScore: 50000,
    diamonds: 1000,
    coins: 0,
    grantsWeeklyKingFrame: true,
    grantsWeeklyKingTitle: true,
    rewardLabel: '1,000 Diamonds + Weekly King Frame + Weekly King Title',
    shortRewardLabel: '1,000 💎 + Weekly King Frame & Title',
  },
  {
    id: 'second',
    minRank: 2,
    maxRank: 2,
    positionLabel: '2nd Place',
    targetScore: 30000,
    diamonds: 500,
    coins: 2000,
    grantsWeeklyKingFrame: false,
    grantsWeeklyKingTitle: false,
    rewardLabel: '500 Diamonds + 2,000 Coins',
    shortRewardLabel: '500 💎 + 2,000 Coins',
  },
  {
    id: 'third',
    minRank: 3,
    maxRank: 3,
    positionLabel: '3rd Place',
    targetScore: 20000,
    diamonds: 500,
    coins: 2000,
    grantsWeeklyKingFrame: false,
    grantsWeeklyKingTitle: false,
    rewardLabel: '500 Diamonds + 2,000 Coins',
    shortRewardLabel: '500 💎 + 2,000 Coins',
  },
  {
    id: 'top10',
    minRank: 4,
    maxRank: 10,
    positionLabel: '4th - 10th',
    targetScore: 10000,
    diamonds: 200,
    coins: 1000,
    grantsWeeklyKingFrame: false,
    grantsWeeklyKingTitle: false,
    rewardLabel: '200 Diamonds + 1,000 Coins',
    shortRewardLabel: '200 💎 + 1,000 Coins',
  },
  {
    id: 'top50',
    minRank: 11,
    maxRank: 50,
    positionLabel: '11th - 50th',
    targetScore: 5000,
    diamonds: 0,
    coins: 500,
    grantsWeeklyKingFrame: false,
    grantsWeeklyKingTitle: false,
    rewardLabel: '500 Coins',
    shortRewardLabel: '500 Coins',
  },
];

export interface TournamentWeekInfo {
  weekId: string; // e.g. "2026-W48"
  previousWeekId: string; // e.g. "2026-W47"
  startMs: number; // Monday 00:00:00.000 UTC
  endMs: number; // Sunday 24:00:00.000 UTC (Next Monday 00:00:00.000 UTC)
  msRemaining: number;
  daysRemaining: number;
  hoursRemaining: number;
  minutesRemaining: number;
  secondsRemaining: number;
  countdownLabel: string; // e.g. "3 Days 5 Hours"
  detailedCountdownLabel: string; // e.g. "3d 5h 12m 44s"
}

export interface WeeklyTournamentEntry {
  entryId: string;
  weekId: string;
  uid: string;
  name: string;
  flag: string;
  photoUrl: string;
  equippedFrame: ProfileFrameId;
  equippedTitleId: string;
  score: number;
  isPublic: boolean;
  updatedAtMs: number;
}

export interface TournamentSettlementOutcome {
  weekId: string;
  rank: number;
  score: number;
  targetScore: number;
  targetCompleted: boolean;
  tier: TournamentRewardTier | null;
  diamondsAwarded: number;
  coinsAwarded: number;
  grantedWeeklyKingFrame: boolean;
  grantedWeeklyKingTitle: boolean;
  rewardLabel: string;
  headline: string;
  message: string;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

/** Computes canonical ISO-8601 week ID ("YYYY-Www") for any UTC timestamp inside that Mon-Sun week */
export function getIsoWeekIdFromMondayMs(mondayUtcMs: number): string {
  // Thursday of the same ISO week determines the ISO week year & week number
  const thursday = new Date(mondayUtcMs + 3 * DAY_MS);
  const isoYear = thursday.getUTCFullYear();
  const jan4 = Date.UTC(isoYear, 0, 4, 0, 0, 0, 0);
  const jan4Day = new Date(jan4).getUTCDay(); // 0=Sun..6=Sat
  const jan4DaysSinceMon = (jan4Day + 6) % 7;
  const week1Monday = jan4 - jan4DaysSinceMon * DAY_MS;
  const weekNum = Math.floor((mondayUtcMs - week1Monday) / WEEK_MS) + 1;
  return `${isoYear}-W${String(Math.max(1, Math.min(53, weekNum))).padStart(2, '0')}`;
}

/**
 * Returns the active Monday 00:00 -> Sunday 24:00 Tournament Week window & live countdown.
 * Every Monday at 00:00 UTC a brand new weekId starts with all players beginning at 0 score.
 */
export function getCurrentTournamentWeekInfo(nowMs = Date.now()): TournamentWeekInfo {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const nowDate = new Date(safeNow);
  const utcDay = nowDate.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const daysSinceMonday = (utcDay + 6) % 7;

  const startMs = Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate() - daysSinceMonday,
    0,
    0,
    0,
    0
  );
  const endMs = startMs + WEEK_MS;
  const prevStartMs = startMs - WEEK_MS;

  const msRemaining = Math.max(0, endMs - safeNow);
  const daysRemaining = Math.floor(msRemaining / DAY_MS);
  const hoursRemaining = Math.floor((msRemaining % DAY_MS) / HOUR_MS);
  const minutesRemaining = Math.floor((msRemaining % HOUR_MS) / MIN_MS);
  const secondsRemaining = Math.floor((msRemaining % MIN_MS) / 1000);

  const dayWord = daysRemaining === 1 ? 'Day' : 'Days';
  const hourWord = hoursRemaining === 1 ? 'Hour' : 'Hours';
  const minWord = minutesRemaining === 1 ? 'Min' : 'Mins';

  const countdownLabel =
    daysRemaining > 0
      ? `${daysRemaining} ${dayWord} ${hoursRemaining} ${hourWord}`
      : hoursRemaining > 0
        ? `${hoursRemaining} ${hourWord} ${minutesRemaining} ${minWord}`
        : `${minutesRemaining} ${minWord} ${secondsRemaining}s`;

  const detailedCountdownLabel = `${daysRemaining}d ${String(hoursRemaining).padStart(2, '0')}h ${String(
    minutesRemaining
  ).padStart(2, '0')}m ${String(secondsRemaining).padStart(2, '0')}s`;

  return {
    weekId: getIsoWeekIdFromMondayMs(startMs),
    previousWeekId: getIsoWeekIdFromMondayMs(prevStartMs),
    startMs,
    endMs,
    msRemaining,
    daysRemaining,
    hoursRemaining,
    minutesRemaining,
    secondsRemaining,
    countdownLabel,
    detailedCountdownLabel,
  };
}

export function getTournamentTierForRank(rankNumber: number): TournamentRewardTier | null {
  if (!Number.isFinite(rankNumber) || rankNumber < 1) return null;
  const r = Math.floor(rankNumber);
  return TOURNAMENT_TIERS.find((t) => r >= t.minRank && r <= t.maxRank) ?? null;
}

export function getTargetScoreForRank(rankNumber: number | null): number {
  if (rankNumber === null || rankNumber < 1) return 5000;
  const tier = getTournamentTierForRank(rankNumber);
  return tier ? tier.targetScore : 5000;
}

export function evaluateTournamentOutcome(
  weekId: string,
  rankNumber: number,
  score: number
): TournamentSettlementOutcome {
  const safeRank = Math.max(1, Math.floor(rankNumber));
  const safeScore = Math.max(0, Math.floor(score));
  const tier = getTournamentTierForRank(safeRank);

  if (!tier) {
    return {
      weekId,
      rank: safeRank,
      score: safeScore,
      targetScore: 5000,
      targetCompleted: false,
      tier: null,
      diamondsAwarded: 0,
      coinsAwarded: 0,
      grantedWeeklyKingFrame: false,
      grantedWeeklyKingTitle: false,
      rewardLabel: '',
      headline: `Rank #${safeRank} - No Reward`,
      message: `You Got Rank #${safeRank} But Target Not Completed, No Reward`,
    };
  }

  const targetCompleted = safeScore >= tier.targetScore;
  if (!targetCompleted) {
    return {
      weekId,
      rank: safeRank,
      score: safeScore,
      targetScore: tier.targetScore,
      targetCompleted: false,
      tier,
      diamondsAwarded: 0,
      coinsAwarded: 0,
      grantedWeeklyKingFrame: false,
      grantedWeeklyKingTitle: false,
      rewardLabel: tier.rewardLabel,
      headline: 'Target Not Completed',
      message: `You Got Rank #${safeRank} But Target Not Completed, No Reward`,
    };
  }

  return {
    weekId,
    rank: safeRank,
    score: safeScore,
    targetScore: tier.targetScore,
    targetCompleted: true,
    tier,
    diamondsAwarded: tier.diamonds,
    coinsAwarded: tier.coins,
    grantedWeeklyKingFrame: tier.grantsWeeklyKingFrame,
    grantedWeeklyKingTitle: tier.grantsWeeklyKingTitle,
    rewardLabel: tier.rewardLabel,
    headline: 'Tournament Ended!',
    message: `Tournament Ended! You Got Rank #${safeRank} - You Won ${tier.rewardLabel}`,
  };
}

function clampName(name: string): string {
  const clean = (name || '').trim().slice(0, 40);
  return clean.length > 0 ? clean : 'Karachi Rider';
}

function clampFlag(flag: string): string {
  const clean = (flag || '').trim().slice(0, 16);
  return clean.length > 0 ? clean : '🇵🇰';
}

function clampPhotoUrl(url: string | undefined): string {
  return (url || '').trim().slice(0, 500);
}

function clampTitleId(titleId: string | null | undefined): string {
  return (titleId || '').trim().slice(0, 40);
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1000000000, Math.floor(value)));
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof (ts as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function sortTournamentEntries(entries: WeeklyTournamentEntry[]): WeeklyTournamentEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.updatedAtMs !== b.updatedAtMs) return a.updatedAtMs - b.updatedAtMs;
    return a.name.localeCompare(b.name);
  });
}

function parseEntryDoc(
  docId: string,
  data: Record<string, unknown> | undefined
): WeeklyTournamentEntry | null {
  if (!data || typeof data.name !== 'string' || data.isPublic !== true) return null;
  const weekId = typeof data.weekId === 'string' ? data.weekId : '';
  const uid = typeof data.uid === 'string' ? data.uid : '';
  if (!weekId || !uid) return null;
  return {
    entryId: typeof data.entryId === 'string' ? data.entryId : docId,
    weekId,
    uid,
    name: clampName(data.name),
    flag: clampFlag(typeof data.flag === 'string' ? data.flag : '🇵🇰'),
    photoUrl: clampPhotoUrl(typeof data.photoUrl === 'string' ? data.photoUrl : ''),
    equippedFrame: normalizeProfileFrameId(
      typeof data.equippedFrame === 'string' ? data.equippedFrame : 'none'
    ),
    equippedTitleId: clampTitleId(
      typeof data.equippedTitleId === 'string' ? data.equippedTitleId : ''
    ),
    score: clampScore(typeof data.score === 'number' ? data.score : 0),
    isPublic: true,
    updatedAtMs: timestampToMs(data.updatedAt) || timestampToMs(data.createdAt),
  };
}

/**
 * Automatically adds Normal Race / Endless Mode runScore to the player's current week
 * Tournament Score in Firestore `/weeklyTournaments/{weekId}__{uid}`.
 */
export async function addScoreToWeeklyTournament(input: {
  uid: string;
  name: string;
  flag: string;
  photoUrl: string;
  equippedFrame: ProfileFrameId;
  equippedTitleId?: string | null;
  deltaScore: number;
}): Promise<number | null> {
  const delta = clampScore(input.deltaScore);
  if (delta <= 0) return null;
  if (!db || !auth?.currentUser) return null;
  if (auth.currentUser.uid !== input.uid) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  const isOAuth = auth.currentUser.providerData.some(
    (p) => p.providerId === 'google.com' || p.providerId === 'facebook.com'
  );
  if (!auth.currentUser.emailVerified && !isOAuth) return null;

  const weekInfo = getCurrentTournamentWeekInfo();
  const entryId = `${weekInfo.weekId}__${input.uid}`;
  const docPath = `weeklyTournaments/${entryId}`;
  const docRef = doc(db, 'weeklyTournaments', entryId);

  const safeName = clampName(input.name);
  const safeFlag = clampFlag(input.flag);
  const safePhoto = clampPhotoUrl(input.photoUrl);
  const safeFrame = normalizeProfileFrameId(input.equippedFrame);
  const safeTitle = clampTitleId(input.equippedTitleId);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = snap.data() as { score?: number };
      const prevScore = clampScore(typeof existing.score === 'number' ? existing.score : 0);
      const nextScore = clampScore(prevScore + delta);
      await updateDoc(docRef, {
        name: safeName,
        flag: safeFlag,
        photoUrl: safePhoto,
        equippedFrame: safeFrame,
        equippedTitleId: safeTitle,
        score: nextScore,
        updatedAt: serverTimestamp(),
      });
      return nextScore;
    } else {
      await setDoc(docRef, {
        entryId,
        weekId: weekInfo.weekId,
        uid: input.uid,
        name: safeName,
        flag: safeFlag,
        photoUrl: safePhoto,
        equippedFrame: safeFrame,
        equippedTitleId: safeTitle,
        score: delta,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return delta;
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('network') || msg.includes('unavailable')) {
      return null;
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    } catch {
      // Logged structurally; never interrupt active gameplay
    }
    return null;
  }
}

/**
 * Syncs profile cosmetic updates (name, flag, photo, frame, title) onto the player's
 * active current-week tournament entry if they already participated this week.
 */
export async function syncProfileToCurrentWeeklyTournament(input: {
  uid: string;
  name: string;
  flag: string;
  photoUrl: string;
  equippedFrame: ProfileFrameId;
  equippedTitleId?: string | null;
}): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== input.uid) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const isOAuth = auth.currentUser.providerData.some(
    (p) => p.providerId === 'google.com' || p.providerId === 'facebook.com'
  );
  if (!auth.currentUser.emailVerified && !isOAuth) return;

  const weekInfo = getCurrentTournamentWeekInfo();
  const entryId = `${weekInfo.weekId}__${input.uid}`;
  const docRef = doc(db, 'weeklyTournaments', entryId);

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    await updateDoc(docRef, {
      name: clampName(input.name),
      flag: clampFlag(input.flag),
      photoUrl: clampPhotoUrl(input.photoUrl),
      equippedFrame: normalizeProfileFrameId(input.equippedFrame),
      equippedTitleId: clampTitleId(input.equippedTitleId),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal cosmetic sync
  }
}

/**
 * Real-time subscription to the live leaderboard for `weekId` from Firestore `/weeklyTournaments`.
 * Uses equality-only filters (weekId + isPublic) so no custom composite index is required.
 */
export function subscribeWeeklyTournament(
  weekId: string,
  onData: (entries: WeeklyTournamentEntry[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  if (!db || !weekId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'weeklyTournaments'),
    where('weekId', '==', weekId),
    where('isPublic', '==', true),
    limit(150)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: WeeklyTournamentEntry[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseEntryDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed && parsed.score > 0) {
          list.push(parsed);
        }
      });
      onData(sortTournamentEntries(list));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'weeklyTournaments');
      } catch {
        // Logged structurally
      }
      onError?.('Could not load Weekly Tournament leaderboard. Check your internet.');
    }
  );
}

/**
 * Fetches final standings for a completed tournament week (e.g. previousWeekId)
 * to display "Last Week Winner: [Name]" and distribute automatic Sunday midnight rewards.
 */
export async function fetchWeeklyTournamentStandings(
  weekId: string
): Promise<WeeklyTournamentEntry[]> {
  if (!db || !weekId) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  try {
    const q = query(
      collection(db, 'weeklyTournaments'),
      where('weekId', '==', weekId),
      where('isPublic', '==', true),
      limit(150)
    );
    const snap = await getDocs(q);
    const list: WeeklyTournamentEntry[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseEntryDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (parsed && parsed.score > 0) {
        list.push(parsed);
      }
    });
    return sortTournamentEntries(list);
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('network') || msg.includes('unavailable')) {
      return [];
    }
    try {
      handleFirestoreError(error, OperationType.LIST, 'weeklyTournaments');
    } catch {
      // Logged structurally
    }
    return [];
  }
}
