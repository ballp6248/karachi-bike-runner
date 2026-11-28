// Global Real Player Leaderboard Service (Firestore /leaderboard/{playerId} — Google & Guest, Zero PII, Zero Bots)
import {
  Timestamp,
  Unsubscribe,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ProfileFrameId, getCurrentConquerorSeasonInfo, normalizeProfileFrameId } from './rank';

export interface RealLeaderboardEntry {
  uid: string;
  name: string;
  flag: string;
  score: number;
  missionScore: number;
  endlessScore: number;
  coins: number;
  level: number;
  lastPlayed: number; // epoch ms
  createdAtMs: number; // epoch ms when player first joined leaderboard
  missionsCompleted: number;
  endlessDistance: number;
  equippedFrame: ProfileFrameId;
  totalScore: number;
  conquerorSeasonNumber: number;
  conquerorSeasonScore: number;
  conquerorSlotNumber: number; // 0 = not Top 3 this season, 1 | 2 | 3 = Top 3 Conqueror slot
  conquerorSeasonLabel: string; // e.g. "Season 1 Conqueror"
  conquerorReachedAt: number; // epoch ms when player reached 150,000 in current season
  equippedTitleId: string; // Applied Achievement Title ID (or '' if none)
  isPublic: boolean;
  isGuest: boolean;
}

const GUEST_ID_REGEX = /^guest_[a-zA-Z0-9_-]{6,64}$/;

// In-memory cache of freshest locally synced entries so LeaderboardModal reflects latest scores immediately
const cachedLeaderboardEntries = new Map<string, RealLeaderboardEntry>();
// Per-UID serialized sync queue so rapid coin + race-finish updates never race on getDoc -> setDoc
const syncQueueByUid = new Map<string, Promise<void>>();

export function getCachedLeaderboardEntry(uid: string | null | undefined): RealLeaderboardEntry | null {
  if (!uid) return null;
  return cachedLeaderboardEntries.get(uid) ?? null;
}

export function clearLeaderboardCache(): void {
  cachedLeaderboardEntries.clear();
}

export function loadTotalMissionsCompleted(minFloor = 0): number {
  return Math.max(0, Math.floor(minFloor));
}

export function saveTotalMissionsCompleted(_count: number): void {
  // Persisted strictly in Firebase Firestore / Guest Storage
}

function clampName(name: string): string {
  const clean = (name || '').trim().slice(0, 40);
  return clean.length > 0 ? clean : 'Karachi Rider';
}

function clampFlag(flag: string): string {
  const clean = (flag || '').trim().slice(0, 16);
  return clean.length > 0 ? clean : '🇵🇰';
}

function clampMissions(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100000, Math.floor(value)));
}

function clampEndlessDistance(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100000000, Math.floor(value)));
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1000000000, Math.floor(value)));
}

function clampCoins(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1000000000, Math.floor(value)));
}

function clampLevel(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(999, Math.floor(value)));
}

function clampSeasonNumber(value: number): number {
  if (!Number.isFinite(value)) return getCurrentConquerorSeasonInfo().seasonNumber;
  return Math.max(1, Math.min(999, Math.floor(value)));
}

function clampSlotNumber(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(3, Math.floor(value)));
}

function clampTimestampMs(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function clampSeasonLabel(label: string | undefined): string {
  return (label || '').trim().slice(0, 40);
}

function clampTitleId(titleId: string | null | undefined): string {
  return (titleId || '').trim().slice(0, 40);
}

function extractTimestampMs(raw: unknown, fallbackMs: number): number {
  if (raw && typeof (raw as Timestamp).toMillis === 'function') {
    const ms = (raw as Timestamp).toMillis();
    if (Number.isFinite(ms) && ms > 0) return Math.floor(ms);
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.floor(raw);
  }
  return fallbackMs;
}

function resolveMissionScoreFromDoc(data: Record<string, unknown>, totalScore: number, endlessDistance: number): number {
  if (typeof data.missionScore === 'number' && Number.isFinite(data.missionScore)) {
    return clampScore(data.missionScore);
  }
  // Legacy docs created before separate missionScore existed: preserve Mission-only totals without leaking Endless runs
  if (endlessDistance === 0 && totalScore > 0) {
    return totalScore;
  }
  return 0;
}

function resolveEndlessScoreFromDoc(data: Record<string, unknown>, endlessDistance: number): number {
  if (typeof data.endlessScore === 'number' && Number.isFinite(data.endlessScore)) {
    return clampScore(data.endlessScore);
  }
  // Legacy Endless fallback uses strictly Endless-mode distance
  return clampScore(endlessDistance);
}

export interface SyncLeaderboardInput {
  uid: string;
  name: string;
  flag: string;
  isGuest?: boolean;
  missionsCompleted: number;
  endlessDistance: number;
  coins?: number;
  level?: number;
  missionScore?: number;
  endlessScore?: number;
  deltaMissionScore?: number;
  deltaEndlessScore?: number;
  equippedFrame?: ProfileFrameId;
  totalScore?: number;
  conquerorSeasonNumber?: number;
  conquerorSeasonScore?: number;
  conquerorSlotNumber?: number;
  conquerorSeasonLabel?: string;
  conquerorReachedAt?: number;
  equippedTitleId?: string | null;
}

/**
 * Syncs a real player (Google OR Guest) to the global public non-PII /leaderboard/{uid} document
 * so every player who installs & opens the game appears immediately on the Global Leaderboard.
 */
export function syncPlayerToLeaderboard(input: SyncLeaderboardInput): Promise<void> {
  const uid = (input.uid || '').trim();
  if (!uid) return Promise.resolve();

  const previous = syncQueueByUid.get(uid) ?? Promise.resolve();
  const nextTask = previous
    .catch(() => {})
    .then(() => executeSyncPlayerToLeaderboard(input));

  syncQueueByUid.set(uid, nextTask);
  return nextTask.finally(() => {
    if (syncQueueByUid.get(uid) === nextTask) {
      syncQueueByUid.delete(uid);
    }
  });
}

async function executeSyncPlayerToLeaderboard(input: SyncLeaderboardInput): Promise<void> {
  const uid = (input.uid || '').trim();
  const isGuestEntry = Boolean(input.isGuest) || GUEST_ID_REGEX.test(uid);

  const curSeason = getCurrentConquerorSeasonInfo();
  const nowMs = Date.now();
  const safeName = clampName(input.name);
  const safeFlag = clampFlag(input.flag);
  const safeMissions = clampMissions(input.missionsCompleted);
  const safeEndless = clampEndlessDistance(input.endlessDistance);
  const safeCoins = clampCoins(input.coins ?? 0);
  const safeLevel = clampLevel(input.level ?? 1);
  const safeFrame = normalizeProfileFrameId(input.equippedFrame);
  const safeTotalScore = clampScore(input.totalScore ?? 0);
  const safeDeltaMission = clampScore(input.deltaMissionScore ?? 0);
  const safeDeltaEndless = clampScore(input.deltaEndlessScore ?? 0);
  const explicitMissionScore =
    input.missionScore !== undefined ? clampScore(input.missionScore) : undefined;
  const explicitEndlessScore =
    input.endlessScore !== undefined ? clampScore(input.endlessScore) : undefined;
  const safeSeasonNumber = clampSeasonNumber(input.conquerorSeasonNumber ?? curSeason.seasonNumber);
  const safeSeasonScore = clampScore(input.conquerorSeasonScore ?? 0);
  // Guests strictly keep slot 0 & empty conqueror season label (Conqueror Top 3 is Google-only)
  const safeSlotNumber = isGuestEntry ? 0 : clampSlotNumber(input.conquerorSlotNumber ?? 0);
  const safeSeasonLabel = isGuestEntry ? '' : clampSeasonLabel(input.conquerorSeasonLabel);
  const safeReachedAt = clampTimestampMs(input.conquerorReachedAt ?? 0);
  const hasExplicitTitle = input.equippedTitleId !== undefined;
  const safeTitleId = clampTitleId(input.equippedTitleId);

  // Immediately update local cache so Leaderboard UI stays instant even before Firestore round-trip
  const prevCached = cachedLeaderboardEntries.get(uid);
  const optimisticMissionScore = Math.max(
    (prevCached?.missionScore ?? 0) + safeDeltaMission,
    explicitMissionScore ?? 0
  );
  const optimisticEndlessScore = Math.max(
    (prevCached?.endlessScore ?? 0) + safeDeltaEndless,
    explicitEndlessScore ?? 0
  );
  const didScoreAdvance = safeDeltaMission > 0 || safeDeltaEndless > 0;
  cachedLeaderboardEntries.set(uid, {
    uid,
    name: safeName,
    flag: safeFlag,
    score: Math.max(prevCached?.score ?? 0, safeTotalScore),
    missionScore: optimisticMissionScore,
    endlessScore: optimisticEndlessScore,
    coins: safeCoins,
    level: Math.max(prevCached?.level ?? 1, safeLevel),
    lastPlayed: didScoreAdvance ? nowMs : (prevCached?.lastPlayed ?? nowMs),
    createdAtMs: prevCached?.createdAtMs ?? nowMs,
    missionsCompleted: Math.max(prevCached?.missionsCompleted ?? 0, safeMissions),
    endlessDistance: Math.max(prevCached?.endlessDistance ?? 0, safeEndless),
    equippedFrame: safeFrame,
    totalScore: Math.max(prevCached?.totalScore ?? 0, safeTotalScore),
    conquerorSeasonNumber: safeSeasonNumber,
    conquerorSeasonScore: Math.max(prevCached?.conquerorSeasonScore ?? 0, safeSeasonScore),
    conquerorSlotNumber: safeSlotNumber,
    conquerorSeasonLabel: safeSeasonLabel || (prevCached?.conquerorSeasonLabel ?? ''),
    conquerorReachedAt: prevCached?.conquerorReachedAt || safeReachedAt,
    equippedTitleId: hasExplicitTitle ? safeTitleId : (prevCached?.equippedTitleId ?? ''),
    isPublic: true,
    isGuest: isGuestEntry,
  });

  if (!db) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  // Enforce identity match before writing:
  // - Google players must match active Firebase Auth UID
  // - Guest players must have a valid guest_* device ID
  if (isGuestEntry) {
    if (!GUEST_ID_REGEX.test(uid)) return;
  } else {
    if (!auth?.currentUser || auth.currentUser.uid !== uid) return;
  }

  const docPath = `leaderboard/${uid}`;
  const docRef = doc(db, 'leaderboard', uid);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = snap.data() as Record<string, unknown>;
      const existingMissions = clampMissions(Number(existing.missionsCompleted ?? 0));
      const existingEndless = clampEndlessDistance(Number(existing.endlessDistance ?? 0));
      const existingTotalScore = clampScore(Number(existing.totalScore ?? existing.score ?? 0));
      const existingMissionScore = resolveMissionScoreFromDoc(
        existing,
        existingTotalScore,
        existingEndless
      );
      const existingEndlessScore = resolveEndlessScoreFromDoc(existing, existingEndless);
      const existingLevel = clampLevel(Number(existing.level ?? 1));
      const existingLastPlayed = clampTimestampMs(Number(existing.lastPlayed ?? 0));
      const existingCreatedAtMs = extractTimestampMs(existing.createdAt, existingLastPlayed || nowMs);

      const mergedMissions = Math.max(existingMissions, safeMissions);
      const mergedEndless = Math.max(existingEndless, safeEndless);
      const mergedTotalScore = Math.max(existingTotalScore, safeTotalScore);
      const mergedMissionScore = Math.max(
        existingMissionScore + safeDeltaMission,
        explicitMissionScore ?? 0
      );
      const mergedEndlessScore = Math.max(
        existingEndlessScore + safeDeltaEndless,
        explicitEndlessScore ?? 0
      );
      const mergedLevel = Math.max(existingLevel, safeLevel);
      const mergedLastPlayed = didScoreAdvance
        ? nowMs
        : existingLastPlayed > 0
          ? existingLastPlayed
          : existingCreatedAtMs;

      const sameSeason = Number(existing.conquerorSeasonNumber ?? 0) === safeSeasonNumber;
      const mergedSeasonScore = sameSeason
        ? Math.max(clampScore(Number(existing.conquerorSeasonScore ?? 0)), safeSeasonScore)
        : safeSeasonScore;
      const mergedSlotNumber = isGuestEntry
        ? 0
        : sameSeason
          ? Math.max(clampSlotNumber(Number(existing.conquerorSlotNumber ?? 0)), safeSlotNumber)
          : safeSlotNumber;
      const existingReachedAt = sameSeason
        ? clampTimestampMs(Number(existing.conquerorReachedAt ?? 0))
        : 0;
      const mergedReachedAt =
        existingReachedAt > 0 && safeReachedAt > 0
          ? Math.min(existingReachedAt, safeReachedAt)
          : existingReachedAt || safeReachedAt;
      const mergedSeasonLabel = isGuestEntry
        ? ''
        : safeSeasonLabel || clampSeasonLabel(typeof existing.conquerorSeasonLabel === 'string' ? existing.conquerorSeasonLabel : '');

      const mergedTitleId = hasExplicitTitle
        ? safeTitleId
        : clampTitleId(typeof existing.equippedTitleId === 'string' ? existing.equippedTitleId : '');

      // Use setDoc(..., { merge: true }) WITHOUT createdAt so createdAt remains strictly immutable
      await setDoc(
        docRef,
        {
          name: safeName,
          flag: safeFlag,
          score: mergedTotalScore,
          missionScore: mergedMissionScore,
          endlessScore: mergedEndlessScore,
          coins: safeCoins,
          level: mergedLevel,
          lastPlayed: mergedLastPlayed,
          isGuest: isGuestEntry,
          missionsCompleted: mergedMissions,
          endlessDistance: mergedEndless,
          equippedFrame: safeFrame,
          totalScore: mergedTotalScore,
          conquerorSeasonNumber: safeSeasonNumber,
          conquerorSeasonScore: mergedSeasonScore,
          conquerorSlotNumber: mergedSlotNumber,
          conquerorSeasonLabel: mergedSeasonLabel,
          conquerorReachedAt: mergedReachedAt,
          equippedTitleId: mergedTitleId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      cachedLeaderboardEntries.set(uid, {
        uid,
        name: safeName,
        flag: safeFlag,
        score: mergedTotalScore,
        missionScore: mergedMissionScore,
        endlessScore: mergedEndlessScore,
        coins: safeCoins,
        level: mergedLevel,
        lastPlayed: mergedLastPlayed,
        createdAtMs: existingCreatedAtMs,
        missionsCompleted: mergedMissions,
        endlessDistance: mergedEndless,
        equippedFrame: safeFrame,
        totalScore: mergedTotalScore,
        conquerorSeasonNumber: safeSeasonNumber,
        conquerorSeasonScore: mergedSeasonScore,
        conquerorSlotNumber: mergedSlotNumber,
        conquerorSeasonLabel: mergedSeasonLabel,
        conquerorReachedAt: mergedReachedAt,
        equippedTitleId: mergedTitleId,
        isPublic: true,
        isGuest: isGuestEntry,
      });
      console.log(
        `[Leaderboard Sync OK] Updated ${docPath} (${isGuestEntry ? 'Guest' : 'Google'}) | mission=${mergedMissionScore} endless=${mergedEndlessScore}`
      );
    } else {
      const initialMissionScore = Math.max(safeDeltaMission, explicitMissionScore ?? 0);
      const initialEndlessScore = Math.max(safeDeltaEndless, explicitEndlessScore ?? 0);

      await setDoc(
        docRef,
        {
          uid,
          name: safeName,
          flag: safeFlag,
          score: safeTotalScore,
          missionScore: initialMissionScore,
          endlessScore: initialEndlessScore,
          coins: safeCoins,
          level: safeLevel,
          lastPlayed: nowMs,
          isGuest: isGuestEntry,
          missionsCompleted: safeMissions,
          endlessDistance: safeEndless,
          equippedFrame: safeFrame,
          totalScore: safeTotalScore,
          conquerorSeasonNumber: safeSeasonNumber,
          conquerorSeasonScore: safeSeasonScore,
          conquerorSlotNumber: safeSlotNumber,
          conquerorSeasonLabel: safeSeasonLabel,
          conquerorReachedAt: safeReachedAt,
          equippedTitleId: safeTitleId,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      cachedLeaderboardEntries.set(uid, {
        uid,
        name: safeName,
        flag: safeFlag,
        score: safeTotalScore,
        missionScore: initialMissionScore,
        endlessScore: initialEndlessScore,
        coins: safeCoins,
        level: safeLevel,
        lastPlayed: nowMs,
        createdAtMs: nowMs,
        missionsCompleted: safeMissions,
        endlessDistance: safeEndless,
        equippedFrame: safeFrame,
        totalScore: safeTotalScore,
        conquerorSeasonNumber: safeSeasonNumber,
        conquerorSeasonScore: safeSeasonScore,
        conquerorSlotNumber: safeSlotNumber,
        conquerorSeasonLabel: safeSeasonLabel,
        conquerorReachedAt: safeReachedAt,
        equippedTitleId: safeTitleId,
        isPublic: true,
        isGuest: isGuestEntry,
      });
      console.log(
        `[Leaderboard Sync OK] Created ${docPath} (${isGuestEntry ? 'Guest' : 'Google'}) | mission=${initialMissionScore} endless=${initialEndlessScore}`
      );
    }
  } catch (error) {
    const errCode = (error as { code?: string })?.code || 'unknown';
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[Leaderboard Sync ERROR] path=${docPath} code=${errCode} message=${msg}`, error);
    if (msg.includes('offline') || msg.includes('network')) {
      return;
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    } catch {
      // Logged structurally by handleFirestoreError; never crash active gameplay
    }
  }
}

/**
 * Subscribes live to ALL real players globally in /leaderboard (Google + Guest, where isPublic == true).
 * Includes players with 0 score. Never filters by friends. Never injects fake/bot players.
 */
export function subscribeRealLeaderboard(
  onData: (entries: RealLeaderboardEntry[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const leaderboardQuery = query(
    collection(db, 'leaderboard'),
    where('isPublic', '==', true),
    limit(250)
  );

  return onSnapshot(
    leaderboardQuery,
    (snapshot) => {
      const curSeason = getCurrentConquerorSeasonInfo();
      const nowMs = Date.now();
      const entries: RealLeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (!data || typeof data.name !== 'string' || data.isPublic !== true) return;
        const entryUid = typeof data.uid === 'string' ? data.uid : docSnap.id;
        const entrySeasonNum = clampSeasonNumber(
          Number(data.conquerorSeasonNumber ?? curSeason.seasonNumber)
        );
        const totalScore = clampScore(Number(data.totalScore ?? data.score ?? 0));
        const endlessDistance = clampEndlessDistance(Number(data.endlessDistance ?? 0));
        const missionScore = resolveMissionScoreFromDoc(data, totalScore, endlessDistance);
        const endlessScore = resolveEndlessScoreFromDoc(data, endlessDistance);
        const lastPlayed = clampTimestampMs(Number(data.lastPlayed ?? 0));
        const createdAtMs = extractTimestampMs(data.createdAt, lastPlayed || nowMs);
        const seasonScore =
          entrySeasonNum === curSeason.seasonNumber
            ? clampScore(
                Number(
                  data.conquerorSeasonScore ?? (curSeason.seasonNumber === 1 ? totalScore : 0)
                )
              )
            : 0;
        const entry: RealLeaderboardEntry = {
          uid: entryUid,
          name: clampName(data.name),
          flag: clampFlag(typeof data.flag === 'string' ? data.flag : '🇵🇰'),
          score: clampScore(Number(data.score ?? totalScore)),
          missionScore,
          endlessScore,
          coins: clampCoins(Number(data.coins ?? 0)),
          level: clampLevel(Number(data.level ?? 1)),
          lastPlayed: lastPlayed || createdAtMs,
          createdAtMs,
          missionsCompleted: clampMissions(Number(data.missionsCompleted ?? 0)),
          endlessDistance,
          equippedFrame: normalizeProfileFrameId(
            typeof data.equippedFrame === 'string' ? data.equippedFrame : undefined
          ),
          totalScore,
          conquerorSeasonNumber: entrySeasonNum,
          conquerorSeasonScore: seasonScore,
          conquerorSlotNumber:
            entrySeasonNum === curSeason.seasonNumber
              ? clampSlotNumber(Number(data.conquerorSlotNumber ?? 0))
              : 0,
          conquerorSeasonLabel: clampSeasonLabel(
            typeof data.conquerorSeasonLabel === 'string' ? data.conquerorSeasonLabel : ''
          ),
          conquerorReachedAt:
            entrySeasonNum === curSeason.seasonNumber
              ? clampTimestampMs(Number(data.conquerorReachedAt ?? 0))
              : 0,
          equippedTitleId: clampTitleId(
            typeof data.equippedTitleId === 'string' ? data.equippedTitleId : ''
          ),
          isPublic: true,
          isGuest: Boolean(data.isGuest) || GUEST_ID_REGEX.test(entryUid),
        };
        entries.push(entry);
        // Keep local cache refreshed with authoritative server values
        const prev = cachedLeaderboardEntries.get(entryUid);
        if (prev) {
          cachedLeaderboardEntries.set(entryUid, {
            ...entry,
            missionScore: Math.max(entry.missionScore, prev.missionScore),
            endlessScore: Math.max(entry.endlessScore, prev.endlessScore),
            createdAtMs: Math.min(entry.createdAtMs, prev.createdAtMs),
          });
        }
      });
      onData(entries);
    },
    (error) => {
      const errCode = (error as { code?: string })?.code || 'unknown';
      console.error(`[Leaderboard Listener ERROR] code=${errCode}`, error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'leaderboard');
      } catch {
        // Logged structurally by handleFirestoreError
      }
      onError?.(`Could not load live leaderboard (${errCode}). Check your internet.`);
    }
  );
}
