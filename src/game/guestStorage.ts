// Guest Local Storage Save System (Mobile / Browser Storage — Completely Separate from Firebase!)
// Stores Guest ID, last active account mode, and full Guest game progress locally on device.

import { BikeId, WeatherType, normalizeBikeId } from './config';
import { RewardsState, loadRewardsState } from './rewards';
import { MissionsState, loadMissionsState, syncMissionsWithToday } from './missions';
import { BikeSkinId, ShopState, loadShopState } from './shop';
import { ProfileFrameId, RankState, loadRankState, syncRankWithCurrentSeason } from './rank';
import { AchievementsState, sanitizeHydratedAchievementsState } from './achievements';
import {
  BattlePassState,
  BpHelmetId,
  BpJacketId,
  BpTrailId,
  CharacterSkinId,
  loadBattlePassState,
} from './battlePass';
import { BikeCustomState, sanitizeBikeCustomState } from './bikeCustom';
import type { FullLocalGameSnapshot } from './cloudSave';

const LAST_ACCOUNT_MODE_KEY = 'kbr_last_account_mode_v1';
const GUEST_ID_KEY = 'kbr_guest_id_v1';
const GUEST_SAVE_KEY = 'kbr_guest_save_v1';

export type StoredAccountMode = 'firebase' | 'guest' | 'none';

export interface GuestLocalSaveDoc {
  guestId: string;
  name: string;
  flag: string;
  photoUrl: string;
  totalGames: number;
  totalWins: number;
  totalDistance: number;
  playerLevel: number;
  playerXp: number;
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
  hasSeenSwipeHint: boolean;
  updatedAt: number;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Returns the persistent unique Guest ID stored on this device, creating one once if absent. */
export function getOrCreateGuestId(): string {
  const storage = getSafeStorage();
  if (storage) {
    try {
      const existing = storage.getItem(GUEST_ID_KEY);
      if (existing && /^guest_[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
        return existing;
      }
    } catch {
      // ignore storage read error
    }
  }
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  const freshId = `guest_${ts}_${rand}`;
  if (storage) {
    try {
      storage.setItem(GUEST_ID_KEY, freshId);
    } catch {
      // ignore storage write error
    }
  }
  return freshId;
}

export function getLastAccountMode(): StoredAccountMode {
  const storage = getSafeStorage();
  if (!storage) return 'none';
  try {
    const raw = storage.getItem(LAST_ACCOUNT_MODE_KEY);
    if (raw === 'firebase' || raw === 'guest' || raw === 'none') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'none';
}

export function setLastAccountMode(mode: StoredAccountMode): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(LAST_ACCOUNT_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function hasSavedGuestProfile(): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    return Boolean(storage.getItem(GUEST_SAVE_KEY));
  } catch {
    return false;
  }
}

/** Safely loads and sanitizes the Guest's saved progress from Mobile/Browser Storage. */
export function loadGuestSaveFromStorage(): GuestLocalSaveDoc | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestLocalSaveDoc> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const guestId =
      typeof parsed.guestId === 'string' && parsed.guestId.startsWith('guest_')
        ? parsed.guestId
        : getOrCreateGuestId();

    const safeName =
      typeof parsed.name === 'string' && parsed.name.trim().length > 0
        ? parsed.name.trim().slice(0, 40)
        : 'Guest Rider';
    const safeFlag =
      typeof parsed.flag === 'string' && parsed.flag.trim().length > 0
        ? parsed.flag.trim().slice(0, 16)
        : '🇵🇰';
    const safePhotoUrl = typeof parsed.photoUrl === 'string' ? parsed.photoUrl.slice(0, 500) : '';

    const baseRewards = loadRewardsState();
    const rawR = parsed.rewards;
    const ownedBikes: BikeId[] = Array.from(
      new Set<BikeId>([
        'fzn-turbo',
        ...(Array.isArray(rawR?.ownedBikes) ? rawR.ownedBikes.map((id) => normalizeBikeId(id)) : []),
      ])
    );

    const rewards: RewardsState = {
      walletCoins: Math.max(0, Math.floor(rawR?.walletCoins ?? baseRewards.walletCoins)),
      diamonds: Math.max(0, Math.floor(rawR?.diamonds ?? baseRewards.diamonds ?? 0)),
      dailyStreakDay: Math.max(0, Math.min(7, Math.floor(rawR?.dailyStreakDay ?? 0))),
      lastDailyClaimDate:
        typeof rawR?.lastDailyClaimDate === 'string' ? rawR.lastDailyClaimDate : null,
      lastFreeSpinAt: Math.max(0, Math.floor(rawR?.lastFreeSpinAt ?? 0)),
      ownedBikes,
      superBikeTrialRuns: Math.max(0, Math.floor(rawR?.superBikeTrialRuns ?? 0)),
      bonusInventory: {
        shield: Math.max(0, Math.floor(rawR?.bonusInventory?.shield ?? 0)),
        magnet: Math.max(0, Math.floor(rawR?.bonusInventory?.magnet ?? 0)),
        nitro: Math.max(0, Math.floor(rawR?.bonusInventory?.nitro ?? 0)),
        petrolFull: Math.max(0, Math.floor(rawR?.bonusInventory?.petrolFull ?? 0)),
        extraHeart: Math.max(0, Math.floor(rawR?.bonusInventory?.extraHeart ?? 0)),
      },
    };

    const rawBike = parsed.selectedBike ? normalizeBikeId(parsed.selectedBike) : 'fzn-turbo';
    const selectedBike: BikeId = ownedBikes.includes(rawBike) ? rawBike : 'fzn-turbo';
    const selectedWeather: WeatherType =
      parsed.selectedWeather === 'sunny' ||
      parsed.selectedWeather === 'rainy' ||
      parsed.selectedWeather === 'night'
        ? parsed.selectedWeather
        : 'night';

    const baseShop = loadShopState();
    const rawOwnedSkins = Array.isArray(parsed.shop?.ownedSkins) ? parsed.shop.ownedSkins : [];
    const ownedSkins: BikeSkinId[] = rawOwnedSkins.includes('default')
      ? rawOwnedSkins
      : ['default', ...rawOwnedSkins];
    const shop: ShopState = {
      ownedSkins,
      equippedSkin:
        parsed.shop?.equippedSkin && ownedSkins.includes(parsed.shop.equippedSkin)
          ? parsed.shop.equippedSkin
          : baseShop.equippedSkin,
      starterPackClaimed: Boolean(parsed.shop?.starterPackClaimed),
      hasVisitedShop: Boolean(parsed.shop?.hasVisitedShop),
    };

    const baseRank = loadRankState(Math.max(0, Math.floor(parsed.highScore ?? 0)));
    const rawRank = parsed.rank;
    const validFrames: Exclude<ProfileFrameId, 'none'>[] = Array.isArray(rawRank?.unlockedFrames)
      ? Array.from(
          new Set(
            rawRank.unlockedFrames.filter(
              (f): f is Exclude<ProfileFrameId, 'none'> =>
                f === 'platinum' ||
                f === 'diamond' ||
                f === 'crown' ||
                f === 'conqueror' ||
                f === 'weekly-king'
            )
          )
        )
      : [];
    const safeEquippedFrame: ProfileFrameId =
      rawRank?.equippedFrame &&
      rawRank.equippedFrame !== 'none' &&
      validFrames.includes(rawRank.equippedFrame)
        ? rawRank.equippedFrame
        : 'none';
    const rank: RankState = syncRankWithCurrentSeason({
      ...baseRank,
      ...rawRank,
      totalScore: Math.max(0, Math.floor(rawRank?.totalScore ?? 0)),
      claimedRankIds: Array.isArray(rawRank?.claimedRankIds) ? rawRank.claimedRankIds : [],
      pendingRankUps: [],
      unlockedFrames: validFrames,
      equippedFrame: safeEquippedFrame,
      unlockedNumberPlate: Boolean(rawRank?.unlockedNumberPlate),
      conquerorSeasonTitles: Array.isArray(rawRank?.conquerorSeasonTitles)
        ? rawRank.conquerorSeasonTitles
        : [],
    });

    const totalGames = Math.max(0, Math.floor(parsed.totalGames ?? 0));
    const totalWins = Math.max(0, Math.floor(parsed.totalWins ?? 0));
    const totalDistance = Math.max(0, Math.floor(parsed.totalDistance ?? 0));
    const playerLevel = Math.max(1, Math.min(99, Math.floor(parsed.playerLevel ?? 1)));
    const playerXp = Math.max(0, Math.min(1000, Math.floor(parsed.playerXp ?? 0)));
    const totalMissionsCompleted = Math.max(0, Math.floor(parsed.totalMissionsCompleted ?? 0));

    const achievements = sanitizeHydratedAchievementsState(parsed.achievements, {
      totalGames,
      totalWins,
      totalDistance,
      totalCoins: rewards.walletCoins,
      totalDiamonds: rewards.diamonds ?? 0,
      rankScore: rank.totalScore,
      dailyMissionsCompleted: totalMissionsCompleted,
      streakDays: rewards.dailyStreakDay,
    });

    const baseMissions = loadMissionsState(rewards.walletCoins);
    const missions: MissionsState =
      parsed.missions && parsed.missions.dailyProgress
        ? syncMissionsWithToday({
            ...baseMissions,
            ...parsed.missions,
          })
        : baseMissions;

    const baseBp = loadBattlePassState();
    const rawBp = parsed.battlePass;
    const ownedHelmets = Array.from(
      new Set<BpHelmetId>([
        'black-gold-helmet',
        ...(Array.isArray(rawBp?.ownedHelmets) ? rawBp.ownedHelmets : []),
      ])
    );
    const ownedJackets = Array.from(
      new Set<BpJacketId>([
        'none',
        ...(Array.isArray(rawBp?.ownedJackets) ? rawBp.ownedJackets : []),
      ])
    );
    const ownedCharacterSkins = Array.from(
      new Set<CharacterSkinId>([
        'default',
        ...(Array.isArray(rawBp?.ownedCharacterSkins) ? rawBp.ownedCharacterSkins : []),
      ])
    );
    const ownedTrails = Array.from(
      new Set<BpTrailId>(Array.isArray(rawBp?.ownedTrails) ? rawBp.ownedTrails : [])
    );
    const battlePass: BattlePassState = {
      ...baseBp,
      ...rawBp,
      xp: Math.max(0, Math.floor(rawBp?.xp ?? baseBp.xp)),
      ownedHelmets,
      ownedJackets,
      ownedCharacterSkins,
      ownedTrails,
      cosmetics: {
        ...baseBp.cosmetics,
        ...(rawBp?.cosmetics ?? {}),
      },
    };

    const bikeCustomState = sanitizeBikeCustomState(parsed.bikeCustomState);
    const tournamentClaimedWeeks = Array.isArray(parsed.tournamentClaimedWeeks)
      ? parsed.tournamentClaimedWeeks
          .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
          .slice(-30)
      : [];

    return {
      guestId,
      name: safeName,
      flag: safeFlag,
      photoUrl: safePhotoUrl,
      totalGames,
      totalWins,
      totalDistance,
      playerLevel,
      playerXp,
      highScore: Math.max(0, Math.floor(parsed.highScore ?? 0)),
      bestEndlessDistance: Math.max(0, Math.floor(parsed.bestEndlessDistance ?? 0)),
      totalMissionsCompleted,
      maxCompletedLevel: Math.max(0, Math.min(5, Math.floor(parsed.maxCompletedLevel ?? 0))),
      selectedBike,
      selectedWeather,
      rewards,
      missions,
      shop,
      rank,
      achievements,
      battlePass,
      bikeCustomState,
      tournamentClaimedWeeks,
      hasSeenSwipeHint: Boolean(parsed.hasSeenSwipeHint),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

/** Immediately saves the Guest's entire progress snapshot into Mobile/Browser Storage (NEVER Firebase). */
export function saveGuestSnapshotToStorage(guestId: string, snap: FullLocalGameSnapshot): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    const doc: GuestLocalSaveDoc = {
      guestId,
      name: (snap.profile.name || 'Guest Rider').trim().slice(0, 40) || 'Guest Rider',
      flag: (snap.profile.flag || '🇵🇰').slice(0, 16) || '🇵🇰',
      photoUrl: (snap.profile.photoUrl || '').slice(0, 500),
      totalGames: Math.max(0, Math.floor(snap.profile.totalGames || 0)),
      totalWins: Math.max(0, Math.floor(snap.profile.totalWins || 0)),
      totalDistance: Math.max(0, Math.floor(snap.profile.totalDistance || 0)),
      playerLevel: Math.max(1, Math.min(99, Math.floor(snap.profile.playerLevel || 1))),
      playerXp: Math.max(0, Math.min(1000, Math.floor(snap.profile.playerXp || 0))),
      highScore: Math.max(0, Math.floor(snap.highScore || 0)),
      bestEndlessDistance: Math.max(0, Math.floor(snap.bestEndlessDistance || 0)),
      totalMissionsCompleted: Math.max(0, Math.floor(snap.totalMissionsCompleted || 0)),
      maxCompletedLevel: Math.max(0, Math.min(5, Math.floor(snap.maxCompletedLevel || 0))),
      selectedBike: snap.selectedBike,
      selectedWeather: snap.selectedWeather,
      rewards: snap.rewards,
      missions: snap.missions,
      shop: snap.shop,
      rank: {
        ...snap.rank,
        pendingRankUps: [],
      },
      achievements: snap.achievements,
      battlePass: snap.battlePass,
      bikeCustomState: sanitizeBikeCustomState(snap.bikeCustomState),
      tournamentClaimedWeeks: snap.tournamentClaimedWeeks.slice(-30),
      hasSeenSwipeHint: Boolean(snap.hasSeenSwipeHint),
      updatedAt: Date.now(),
    };
    storage.setItem(GUEST_ID_KEY, guestId);
    storage.setItem(GUEST_SAVE_KEY, JSON.stringify(doc));
    return true;
  } catch (err) {
    console.error('Guest local storage save failed:', err);
    return false;
  }
}
