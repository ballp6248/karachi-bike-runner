// 100% Firebase Firestore Cloud Save & Real-Time Cross-Device Sync (Zero localStorage)
import {
  Timestamp,
  Unsubscribe,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { BikeId, WeatherType } from './config';
import { BonusInventory, RewardsState } from './rewards';
import { MissionsState } from './missions';
import { BikeSkinId, ShopState } from './shop';
import { ProfileFrameId, RankId, RankState, getRankProgress } from './rank';
import { AchievementsState, isValidEquippedTitleId } from './achievements';
import { BikeCustomState, sanitizeBikeCustomState } from './bikeCustom';
import {
  BattlePassState,
  BpHelmetId,
  BpJacketId,
  BpTrailId,
  CharacterSkinId,
  getBpLevelInfo,
  getTodayBpKey,
  getWeekBpKey,
} from './battlePass';

export interface CountryFlagOption {
  code: string;
  flag: string;
  label: string;
}

export const COUNTRY_FLAGS: CountryFlagOption[] = [
  { code: 'PK', flag: '🇵🇰', label: 'Pakistan' },
  { code: 'AE', flag: '🇦🇪', label: 'UAE' },
  { code: 'SA', flag: '🇸🇦', label: 'Saudi Arabia' },
  { code: 'GB', flag: '🇬🇧', label: 'UK' },
  { code: 'US', flag: '🇺🇸', label: 'USA' },
  { code: 'CA', flag: '🇨🇦', label: 'Canada' },
  { code: 'TR', flag: '🇹🇷', label: 'Turkey' },
  { code: 'IN', flag: '🇮🇳', label: 'India' },
  { code: 'BD', flag: '🇧🇩', label: 'Bangladesh' },
  { code: 'AU', flag: '🇦🇺', label: 'Australia' },
];

export type AuthAccountMode = 'guest' | 'firebase';

export interface PlayerProfileState {
  mode: AuthAccountMode;
  uid: string | null;
  name: string;
  flag: string;
  photoUrl: string;
  email: string;
  provider: 'google' | 'facebook' | null;
  totalGames: number;
  totalWins: number;
  totalDistance: number;
  playerLevel: number;
  playerXp: number;
  hasChosenAccount: boolean;
}

export interface PlayerCloudSaveDoc {
  uid: string;
  name: string;
  flag: string;
  photoUrl: string;
  email: string;
  provider: 'google' | 'facebook';
  coins: number;
  diamonds: number;
  totalScore: number;
  rankId: RankId;
  bestScore: number;
  bestEndlessDistance: number;
  totalMissionsCompleted: number;
  maxCompletedLevel: number;
  selectedBike: BikeId;
  selectedWeather: WeatherType;
  ownedBikes: BikeId[];
  ownedSkins: BikeSkinId[];
  equippedSkin: BikeSkinId;
  ownedHelmets: BpHelmetId[];
  ownedTrails: BpTrailId[];
  ownedJackets: BpJacketId[];
  ownedCharacterSkins: CharacterSkinId[];
  equippedHelmet: BpHelmetId;
  equippedTrail: BpTrailId;
  equippedJacket: BpJacketId;
  equippedCharacterSkin: CharacterSkinId;
  dragonSkin: boolean;
  rpPlateCode: string;
  rpTitle: string;
  rpHorn: string;
  rpXp: number;
  rpLevel: number;
  rpIsPremium: boolean;
  rpIsDiamondPremium: boolean;
  mythicSuitEarlyUnlocked: boolean;
  unlimitedPetrolUntil: number;
  rpClaimedFreeLevels: number[];
  rpClaimedPremiumLevels: number[];
  rpSeasonStartedAt: number;
  rpLastLoginXpDate: string;
  rpMissionDailyDate: string;
  rpMissionDailyClaimed: string[];
  rpMissionWeeklyKey: string;
  rpMissionWeeklyClaimed: string[];
  rpMissionSeasonClaimed: string[];
  totalGames: number;
  totalWins: number;
  totalDistance: number;
  playerLevel: number;
  playerXp: number;
  level?: number;
  xp?: number;
  titles?: string[];
  bikes?: BikeId[];
  bonusInventory: BonusInventory;
  dailyStreakDay: number;
  lastDailyClaimDate: string;
  lastFreeSpinAt: number;
  superBikeTrialRuns: number;
  claimedRankIds: RankId[];
  unlockedFrames: Exclude<ProfileFrameId, 'none'>[];
  equippedFrame: ProfileFrameId;
  unlockedNumberPlate: boolean;
  conquerorSeasonNumber: number;
  conquerorSeasonScore: number;
  conquerorSlotNumber: number;
  conquerorReachedAt: number;
  conquerorSeasonTitles: string[];
  equippedConquerorSeasonLabel: string;
  achievementsState: AchievementsState;
  missionsState: MissionsState;
  bikeCustomState: BikeCustomState;
  tournamentClaimedWeeks: string[];
  starterPackClaimed: boolean;
  hasVisitedShop: boolean;
  bikeLockFixMigrated: boolean;
  hasSeenSwipeHint: boolean;
  createdAt?: Timestamp | ReturnType<typeof serverTimestamp>;
  updatedAt?: Timestamp | ReturnType<typeof serverTimestamp>;
}

/** Pure in-memory default profile (ZERO localStorage) */
export function loadLocalProfile(): PlayerProfileState {
  return {
    mode: 'guest',
    uid: null,
    name: 'Karachi Rider',
    flag: '🇵🇰',
    photoUrl: '',
    email: '',
    provider: null,
    totalGames: 0,
    totalWins: 0,
    totalDistance: 0,
    playerLevel: 1,
    playerXp: 0,
    hasChosenAccount: false,
  };
}

export function saveLocalProfile(_profile: PlayerProfileState) {
  // Persisted strictly in Firebase Firestore (zero localStorage)
}

let inMemoryCloudDirty = false;

export function setCloudSyncDirty(dirty: boolean) {
  inMemoryCloudDirty = dirty;
}

export function isCloudSyncDirty(): boolean {
  return inMemoryCloudDirty;
}

export interface FullLocalGameSnapshot {
  profile: PlayerProfileState;
  highScore: number;
  bestEndlessDistance: number;
  totalMissionsCompleted: number;
  maxCompletedLevel: number;
  selectedBike: BikeId;
  selectedWeather: WeatherType;
  rewards: RewardsState;
  missions: MissionsState;
  shop: ShopState;
  rank: RankState;
  achievements: AchievementsState;
  battlePass: BattlePassState;
  bikeCustomState: BikeCustomState;
  tournamentClaimedWeeks: string[];
  bikeLockFixMigrated: boolean;
  hasSeenSwipeHint: boolean;
}

function isOfflineNetworkError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to fetch') ||
    msg.includes('client is offline')
  );
}

/** Builds a strictly bounded, Firestore-rules-compliant payload (native Maps & Lists, zero JSON.stringify) */
export function buildCloudPayload(
  uid: string,
  snap: FullLocalGameSnapshot
): Omit<PlayerCloudSaveDoc, 'createdAt' | 'updatedAt'> {
  const rankInfo = getRankProgress(snap.rank.totalScore);
  const bpInfo = getBpLevelInfo(snap.battlePass.xp);
  const safeName = (snap.profile.name || 'Karachi Rider').trim().slice(0, 40) || 'Karachi Rider';
  const safeFlag = (snap.profile.flag || '🇵🇰').slice(0, 16) || '🇵🇰';
  const validFrames: Exclude<ProfileFrameId, 'none'>[] = Array.from(
    new Set(
      (snap.rank.unlockedFrames ?? []).filter(
        (f): f is Exclude<ProfileFrameId, 'none'> =>
          f === 'platinum' ||
          f === 'diamond' ||
          f === 'crown' ||
          f === 'conqueror' ||
          f === 'weekly-king'
      )
    )
  ).slice(0, 10);
  const safeEquippedFrame: ProfileFrameId =
    snap.rank.equippedFrame === 'platinum' ||
    snap.rank.equippedFrame === 'diamond' ||
    snap.rank.equippedFrame === 'crown' ||
    snap.rank.equippedFrame === 'conqueror' ||
    snap.rank.equippedFrame === 'weekly-king'
      ? snap.rank.equippedFrame
      : 'none';

  return {
    uid: uid.slice(0, 128),
    name: safeName,
    flag: safeFlag,
    photoUrl: (snap.profile.photoUrl || '').slice(0, 500),
    email: (snap.profile.email || '').slice(0, 160),
    provider: snap.profile.provider === 'facebook' ? 'facebook' : 'google',
    coins: Math.max(0, Math.min(100000000, Math.floor(snap.rewards.walletCoins || 0))),
    diamonds: Math.max(0, Math.min(10000000, Math.floor(snap.rewards.diamonds || 0))),
    totalScore: Math.max(0, Math.min(1000000000, Math.floor(snap.rank.totalScore || 0))),
    rankId: rankInfo.current.id,
    bestScore: Math.max(0, Math.min(100000000, Math.floor(snap.highScore || 0))),
    bestEndlessDistance: Math.max(
      0,
      Math.min(100000000, Math.floor(snap.bestEndlessDistance || 0))
    ),
    totalMissionsCompleted: Math.max(
      0,
      Math.min(100000, Math.floor(snap.totalMissionsCompleted || 0))
    ),
    maxCompletedLevel: Math.max(0, Math.min(5, Math.floor(snap.maxCompletedLevel || 0))),
    selectedBike: snap.selectedBike,
    selectedWeather: snap.selectedWeather,
    ownedBikes: Array.from(new Set(snap.rewards.ownedBikes)).slice(0, 30),
    ownedSkins: Array.from(new Set(snap.shop.ownedSkins)).slice(0, 30),
    equippedSkin: snap.shop.equippedSkin || 'default',
    ownedHelmets: Array.from(new Set(snap.battlePass.ownedHelmets)).slice(0, 20),
    ownedTrails: Array.from(new Set(snap.battlePass.ownedTrails)).slice(0, 20),
    ownedJackets: Array.from(new Set(['none' as BpJacketId, ...(snap.battlePass.ownedJackets ?? [])])).slice(0, 20),
    ownedCharacterSkins: Array.from(
      new Set(['default' as CharacterSkinId, ...(snap.battlePass.ownedCharacterSkins ?? [])])
    ).slice(0, 20),
    equippedHelmet: snap.battlePass.cosmetics.helmet || 'black-gold-helmet',
    equippedTrail: snap.battlePass.cosmetics.trail || 'none',
    equippedJacket: snap.battlePass.cosmetics.jacket || 'none',
    equippedCharacterSkin: snap.battlePass.cosmetics.characterSkin || 'default',
    dragonSkin:
      Boolean(snap.battlePass.cosmetics.dragonSkin) ||
      snap.battlePass.cosmetics.characterSkin === 'dragon-rider',
    rpPlateCode: (snap.battlePass.cosmetics.plateCode ?? '').slice(0, 24),
    rpTitle: (snap.battlePass.cosmetics.title ?? '').slice(0, 40),
    rpHorn: (snap.battlePass.cosmetics.horn ?? '').slice(0, 24),
    rpXp: Math.max(0, Math.min(10000000, Math.floor(snap.battlePass.xp || 0))),
    rpLevel: Math.max(1, Math.min(100, bpInfo.level)),
    rpIsPremium: Boolean(snap.battlePass.isPremium),
    rpIsDiamondPremium: Boolean(snap.battlePass.isDiamondPremium),
    mythicSuitEarlyUnlocked: Boolean(snap.battlePass.mythicSuitEarlyUnlocked),
    unlimitedPetrolUntil: Math.max(0, Math.floor(snap.battlePass.unlimitedPetrolUntil || 0)),
    rpClaimedFreeLevels: Array.from(new Set(snap.battlePass.claimedFreeLevels))
      .filter((n) => typeof n === 'number' && n >= 1 && n <= 100)
      .slice(0, 100),
    rpClaimedPremiumLevels: Array.from(new Set(snap.battlePass.claimedPremiumLevels))
      .filter((n) => typeof n === 'number' && n >= 1 && n <= 100)
      .slice(0, 100),
    rpSeasonStartedAt: Math.max(0, Math.floor(snap.battlePass.seasonStartedAt || Date.now())),
    rpLastLoginXpDate: (snap.battlePass.lastLoginXpDate ?? '').slice(0, 20),
    rpMissionDailyDate: (snap.battlePass.rpMissionDailyDate ?? getTodayBpKey()).slice(0, 20),
    rpMissionDailyClaimed: Array.from(new Set(snap.battlePass.rpMissionDailyClaimed ?? []))
      .filter((s): s is string => typeof s === 'string')
      .slice(0, 30),
    rpMissionWeeklyKey: (snap.battlePass.rpMissionWeeklyKey ?? getWeekBpKey()).slice(0, 20),
    rpMissionWeeklyClaimed: Array.from(new Set(snap.battlePass.rpMissionWeeklyClaimed ?? []))
      .filter((s): s is string => typeof s === 'string')
      .slice(0, 30),
    rpMissionSeasonClaimed: Array.from(new Set(snap.battlePass.rpMissionSeasonClaimed ?? []))
      .filter((s): s is string => typeof s === 'string')
      .slice(0, 30),
    totalGames: Math.max(0, Math.min(10000000, Math.floor(snap.profile.totalGames || 0))),
    totalWins: Math.max(0, Math.min(10000000, Math.floor(snap.profile.totalWins || 0))),
    totalDistance: Math.max(
      0,
      Math.min(
        1000000000,
        Math.floor(Math.max(snap.profile.totalDistance || 0, snap.achievements.stats.totalMeters || 0))
      )
    ),
    playerLevel: Math.max(1, Math.min(99, Math.floor(snap.profile.playerLevel || 1))),
    playerXp: Math.max(0, Math.min(1000, Math.floor(snap.profile.playerXp || 0))),
    level: Math.max(1, Math.min(99, Math.floor(snap.profile.playerLevel || 1))),
    xp: Math.max(0, Math.min(1000, Math.floor(snap.profile.playerXp || 0))),
    titles: Array.from(new Set(snap.achievements.unlockedTitles))
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .slice(0, 40),
    bikes: Array.from(new Set(snap.rewards.ownedBikes)).slice(0, 30),
    bonusInventory: {
      shield: Math.max(0, Math.min(999, Math.floor(snap.rewards.bonusInventory.shield || 0))),
      magnet: Math.max(0, Math.min(999, Math.floor(snap.rewards.bonusInventory.magnet || 0))),
      nitro: Math.max(0, Math.min(999, Math.floor(snap.rewards.bonusInventory.nitro || 0))),
      petrolFull: Math.max(0, Math.min(999, Math.floor(snap.rewards.bonusInventory.petrolFull || 0))),
      extraHeart: Math.max(0, Math.min(999, Math.floor(snap.rewards.bonusInventory.extraHeart || 0))),
    },
    dailyStreakDay: Math.max(0, Math.min(7, Math.floor(snap.rewards.dailyStreakDay || 0))),
    lastDailyClaimDate: (snap.rewards.lastDailyClaimDate ?? '').slice(0, 20),
    lastFreeSpinAt: Math.max(0, Math.floor(snap.rewards.lastFreeSpinAt || 0)),
    superBikeTrialRuns: Math.max(0, Math.min(100, Math.floor(snap.rewards.superBikeTrialRuns || 0))),
    claimedRankIds: Array.from(new Set(snap.rank.claimedRankIds)).slice(0, 10),
    unlockedFrames: validFrames,
    equippedFrame: safeEquippedFrame,
    unlockedNumberPlate: Boolean(snap.rank.unlockedNumberPlate),
    conquerorSeasonNumber: Math.max(1, Math.min(999, Math.floor(snap.rank.conquerorSeasonNumber || 1))),
    conquerorSeasonScore: Math.max(0, Math.min(1000000000, Math.floor(snap.rank.conquerorSeasonScore || 0))),
    conquerorSlotNumber: Math.max(0, Math.min(3, Math.floor(snap.rank.conquerorSlotNumber || 0))),
    conquerorReachedAt: Math.max(0, Math.floor(snap.rank.conquerorReachedAt || 0)),
    conquerorSeasonTitles: Array.from(
      new Set(
        (snap.rank.conquerorSeasonTitles ?? [])
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().slice(0, 40))
      )
    ).slice(0, 20),
    equippedConquerorSeasonLabel: (snap.rank.equippedConquerorSeasonLabel || '').trim().slice(0, 40),
    achievementsState: {
      stats: { ...snap.achievements.stats },
      unlockedIds: Array.from(new Set(snap.achievements.unlockedIds)).slice(0, 40),
      claimedIds: Array.from(new Set(snap.achievements.claimedIds)).slice(0, 40),
      unlockedTitles: Array.from(new Set(snap.achievements.unlockedTitles)).slice(0, 40),
      equippedTitleId:
        snap.achievements.equippedTitleId &&
        isValidEquippedTitleId(snap.achievements.equippedTitleId)
          ? snap.achievements.equippedTitleId
          : null,
    },
    missionsState: {
      firstDateKey: snap.missions.firstDateKey,
      dailyDateKey: snap.missions.dailyDateKey,
      dailyProgress: { ...snap.missions.dailyProgress },
      dailyClaimed: { ...snap.missions.dailyClaimed },
      weeklyPlayStreak: Math.max(0, Math.floor(snap.missions.weeklyPlayStreak || 0)),
      lastPlayedDateKey: snap.missions.lastPlayedDateKey ?? null,
      weeklyClaimed: { ...snap.missions.weeklyClaimed },
      totalCoinsEarned: Math.max(0, Math.floor(snap.missions.totalCoinsEarned || 0)),
      superBikeSkinUnlocked: Boolean(snap.missions.superBikeSkinUnlocked),
      superBikeSkinEquipped: Boolean(snap.missions.superBikeSkinEquipped),
    },
    bikeCustomState: sanitizeBikeCustomState(snap.bikeCustomState),
    tournamentClaimedWeeks: Array.from(
      new Set(
        (snap.tournamentClaimedWeeks ?? [])
          .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
          .map((w) => w.trim().slice(0, 16))
      )
    ).slice(-30),
    starterPackClaimed: Boolean(snap.shop.starterPackClaimed),
    hasVisitedShop: Boolean(snap.shop.hasVisitedShop),
    bikeLockFixMigrated: Boolean(snap.bikeLockFixMigrated),
    hasSeenSwipeHint: Boolean(snap.hasSeenSwipeHint),
  };
}

export type CloudFetchResult =
  | { status: 'found'; doc: PlayerCloudSaveDoc; migratedFromLegacy?: boolean }
  | { status: 'not_found' }
  | { status: 'offline' };

/** Strictly fetches the player's cloud save document from Firestore `/users/{uid}` (with cold-start retry and one-time legacy `/players/{uid}` fallback) */
export async function fetchCloudSave(uid: string): Promise<CloudFetchResult> {
  if (!db || !uid) return { status: 'offline' };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  console.log(`[Google Load] Calling getDoc on exact path: ${userPath}`);

  const readDocWithColdStartRetry = async () => {
    try {
      return await getDocFromServer(userRef);
    } catch (firstErr) {
      if (!isOfflineNetworkError(firstErr)) {
        throw firstErr;
      }
      // Retry once after brief cold-start WebChannel settle, then fall back to standard getDoc
      await new Promise((r) => window.setTimeout(r, 400));
      try {
        return await getDocFromServer(userRef);
      } catch (secondErr) {
        if (!isOfflineNetworkError(secondErr)) {
          throw secondErr;
        }
        return await getDoc(userRef);
      }
    }
  };

  try {
    const userSnap = await readDocWithColdStartRetry();
    if (userSnap.exists()) {
      const data = userSnap.data() as PlayerCloudSaveDoc;
      console.log(
        `[Google Load] Found existing doc at ${userPath} | Coins: ${data.coins ?? 0} | Level: ${data.playerLevel ?? data.level ?? 1} | XP: ${data.playerXp ?? data.xp ?? 0}`
      );
      return {
        status: 'found',
        doc: data,
        migratedFromLegacy: false,
      };
    }

    // Check legacy `/players/{uid}` once so existing accounts seamlessly migrate into `/users/{uid}`
    try {
      const legacySnap = await getDoc(doc(db, 'players', uid));
      if (legacySnap.exists()) {
        const legacyData = legacySnap.data() as PlayerCloudSaveDoc;
        console.log(
          `[Google Load] Migrating legacy players/${uid} -> ${userPath} | Coins: ${legacyData.coins ?? 0}`
        );
        return {
          status: 'found',
          doc: legacyData,
          migratedFromLegacy: true,
        };
      }
    } catch {
      // Ignore legacy lookup failures if /players/{uid} does not exist
    }

    console.log(`[Google Load] No existing doc at ${userPath} — will create new doc for UID: ${uid}`);
    return { status: 'not_found' };
  } catch (error) {
    const errCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? 'unknown')
        : 'unknown';
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(`[Google Load ERROR] code=${errCode} | path=${userPath} | uid=${uid} | message=${errMsg}`, error);
    if (isOfflineNetworkError(error)) {
      return { status: 'offline' };
    }
    try {
      handleFirestoreError(error, OperationType.GET, userPath);
    } catch {
      // Structured diagnostics logged above; rethrow readable error preserving Firebase code
    }
    const surfaced = new Error(`Firebase error (${errCode}): ${errMsg}`) as Error & { code?: string };
    surfaced.code = errCode;
    throw surfaced;
  }
}

/** Real-time cross-device listener on `/users/{uid}` so 2 devices stay synced live */
export function subscribeCloudSave(
  uid: string,
  callbacks: {
    onServerDoc: (cloudDoc: PlayerCloudSaveDoc, meta: { hasPendingWrites: boolean; fromCache: boolean }) => void;
    onConnectionState: (connected: boolean) => void;
  }
): Unsubscribe {
  if (!db || !uid) {
    callbacks.onConnectionState(false);
    return () => {};
  }
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    { includeMetadataChanges: true },
    (snap) => {
      const fromCache = snap.metadata.fromCache;
      const hasPendingWrites = snap.metadata.hasPendingWrites;
      if (!fromCache) {
        callbacks.onConnectionState(true);
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        callbacks.onConnectionState(false);
      }
      if (snap.exists() && !fromCache) {
        callbacks.onServerDoc(snap.data() as PlayerCloudSaveDoc, {
          hasPendingWrites,
          fromCache,
        });
      }
    },
    (error) => {
      const errCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code ?? 'unknown')
          : 'unknown';
      console.error(`[Google Sync Listener ERROR] code=${errCode} | path=${path}`, error);
      if (isOfflineNetworkError(error)) {
        callbacks.onConnectionState(false);
        return;
      }
      callbacks.onConnectionState(false);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged structurally for diagnostics
      }
    }
  );
}

/** Creates or updates the player's cloud save document in Firestore `/users/{uid}` strictly using setDoc(..., { merge: true }) */
export async function pushCloudSave(
  uid: string,
  snap: FullLocalGameSnapshot,
  existsInCloud: boolean
): Promise<boolean> {
  if (!db || !uid) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  // Strictly enforce exact Firebase Auth UID (never random or mismatched UID)
  const activeAuthUid = auth?.currentUser?.uid;
  if (!activeAuthUid || activeAuthUid !== uid) {
    const mismatchErr = new Error(
      `Firebase error (auth-uid-mismatch): Signed-in UID (${activeAuthUid ?? 'none'}) does not match target UID (${uid})`
    ) as Error & { code?: string };
    mismatchErr.code = 'auth-uid-mismatch';
    console.error(`[Google Save ERROR] code=auth-uid-mismatch | uid=${uid}`, mismatchErr);
    throw mismatchErr;
  }

  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const payload = buildCloudPayload(uid, snap);
  const { uid: _immutableUid, ...updatable } = payload;
  void _immutableUid;

  const logSuccess = () => {
    setCloudSyncDirty(false);
    console.log(`Google Save Success for UID: ${uid}`, {
      path,
      coins: payload.coins,
      level: payload.level,
      xp: payload.xp,
      titles: payload.titles,
      bikes: payload.bikes,
    });
  };

  try {
    if (!existsInCloud) {
      await setDoc(
        docRef,
        {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(
        docRef,
        {
          ...updatable,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    logSuccess();
    return true;
  } catch (error) {
    const firstCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? 'unknown')
        : 'unknown';
    const firstMsg = error instanceof Error ? error.message : String(error);
    console.error(
      `[Google Save ERROR] code=${firstCode} | path=${path} | uid=${uid} | existsInCloud=${existsInCloud} | message=${firstMsg}`,
      error
    );

    if (isOfflineNetworkError(error)) {
      return false;
    }

    // Bidirectional merge:true fallback in case document existence state differed
    try {
      if (existsInCloud) {
        await setDoc(
          docRef,
          {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await setDoc(
          docRef,
          {
            ...updatable,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      logSuccess();
      return true;
    } catch (retryErr) {
      const retryCode =
        typeof retryErr === 'object' && retryErr !== null && 'code' in retryErr
          ? String((retryErr as { code?: unknown }).code ?? 'unknown')
          : 'unknown';
      const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
      console.error(
        `[Google Save RETRY ERROR] code=${retryCode} | path=${path} | uid=${uid} | message=${retryMsg}`,
        retryErr
      );
      if (isOfflineNetworkError(retryErr)) return false;
      try {
        handleFirestoreError(retryErr, existsInCloud ? OperationType.CREATE : OperationType.UPDATE, path);
      } catch {
        // Structured diagnostics logged above; rethrow readable error preserving real Firebase error code
      }
      const surfaced = new Error(`Firebase error (${retryCode}): ${retryMsg}`) as Error & {
        code?: string;
      };
      surfaced.code = retryCode;
      throw surfaced;
    }
  }
}
