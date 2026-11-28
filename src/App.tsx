import { useCallback, useEffect, useRef, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { BikeSelectScreen } from './components/BikeSelectScreen';
import { GameScreen } from './components/GameScreen';
import { LoadingScreen } from './components/LoadingScreen';
import {
  BIKES,
  BikeConfig,
  BikeId,
  GameMode,
  GarageBikeId,
  WeatherType,
  getPlayerLevel,
  isBikeUnlocked,
  loadBestEndlessDistance,
  loadSavedProgress,
  loadSavedWeather,
  normalizeBikeId,
  saveBestEndlessDistance,
  saveCompletedLevel,
  saveHighScore,
  saveSelectedBike,
  saveSelectedWeather,
} from './game/config';
import {
  DAILY_REWARD_DIAMONDS,
  DailyRewardSpec,
  MISSION_REWARD_DIAMONDS,
  PAID_SPIN_COST,
  RewardsState,
  SPIN_DIAMOND_COST,
  SpinSegment,
  getFreeSpinStatus,
  loadRewardsState,
  saveRewardsState,
} from './game/rewards';
import {
  DailyMissionWithProgress,
  MissionsState,
  WeeklyMissionWithProgress,
  getActiveDailyMissions,
  loadMissionsState,
  saveMissionsState,
  syncMissionsWithToday,
} from './game/missions';
import {
  BIKE_SKINS,
  BikeSkinId,
  PowerUpShopItem,
  ShopState,
  loadShopState,
  saveShopState,
} from './game/shop';
import {
  CONQUEROR_MIN_SCORE,
  ProfileFrameId,
  RANK_TIERS,
  RankState,
  RankTierSpec,
  applyRunScoreToRank,
  getCurrentConquerorSeasonInfo,
  getUnclaimedReachedTiers,
  loadRankState,
  saveRankState,
  syncRankWithCurrentSeason,
} from './game/rank';
import {
  ConquerorSlotRecord,
  claimConquerorSeasonSlot,
  subscribeConquerorSeasonSlots,
} from './game/conquerorSeason';
import {
  BikeCustomConfig,
  BikeCustomCurrency,
  BikeCustomState,
  getBikeCustomForBike,
  loadBikeCustomState,
  sanitizeBikeCustomConfig,
  sanitizeBikeCustomState,
} from './game/bikeCustom';
import {
  AchievementProgressItem,
  AchievementSpec,
  AchievementStatUpdate,
  AchievementsState,
  EquippedTitleId,
  applyAchievementUpdate,
  isSpecialTitleId,
  loadAchievementsState,
  recordDailyLoginForAchievements,
  sanitizeHydratedAchievementsState,
  saveAchievementsState,
} from './game/achievements';
import {
  BattlePassState,
  BpHelmetId,
  BpJacketId,
  BpRewardSpec,
  BpTrailId,
  CharacterSkinId,
  MAX_REWARD_DIAMONDS,
  MYTHIC_SUIT_EARLY_DIAMOND_COST,
  PREMIUM_PASS_DIAMOND_COST,
  PREMIUM_PLUS_25_DIAMOND_COST,
  RpMissionWithProgress,
  SEASON_1_LEVELS,
  checkAndRolloverBattlePassSeason,
  getBpLevelInfo,
  getDuplicateReplacementCoins,
  getTodayBpKey,
  getWeekBpKey,
  loadBattlePassState,
  saveBattlePassState,
} from './game/battlePass';
import { DiamondShopPack } from './game/diamondShop';
import {
  COLLECTION_CHARACTER_SKINS,
  COLLECTION_HELMETS,
  COLLECTION_JACKETS,
  COLLECTION_TRAILS,
} from './game/collection';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, checkFirebaseServerConnection, signOutReal } from './firebase';
import {
  FullLocalGameSnapshot,
  PlayerCloudSaveDoc,
  PlayerProfileState,
  fetchCloudSave,
  loadLocalProfile,
  pushCloudSave,
  subscribeCloudSave,
} from './game/cloudSave';
import {
  GuestLocalSaveDoc,
  getLastAccountMode,
  getOrCreateGuestId,
  loadGuestSaveFromStorage,
  saveGuestSnapshotToStorage,
  setLastAccountMode,
} from './game/guestStorage';
import {
  loadTotalMissionsCompleted,
  syncPlayerToLeaderboard,
} from './game/leaderboard';
import {
  AdminGiftResult,
  executeAdminGiftDiamonds,
  executeDeveloperAdminReset,
} from './game/adminReset';
import { setRiderPresence } from './game/friends';
import { awardRaceXp } from './game/playerLevel';
import {
  TournamentSettlementOutcome,
  WEEKLY_KING_FRAME_ID,
  WEEKLY_KING_TITLE_NAME,
  WeeklyTournamentEntry,
  addScoreToWeeklyTournament,
  evaluateTournamentOutcome,
  fetchWeeklyTournamentStandings,
  getCurrentTournamentWeekInfo,
  subscribeWeeklyTournament,
  syncProfileToCurrentWeeklyTournament,
} from './game/weeklyTournament';
import { RankUpModal } from './components/RankModals';
import { LevelUpModal } from './components/LevelUpModal';
import { AchievementToast } from './components/AchievementToast';
import { AchievementUnlockModal } from './components/AchievementUnlockModal';
import { TournamentResultModal } from './components/TournamentResultModal';
import { ConfettiBurst } from './components/ConfettiBurst';
import { sound } from './game/sound';

type ScreenState = 'HOME' | 'BIKE_SELECT' | 'PLAYING';

/**
 * Computes ONLY legitimately unlocked starter + Rank Gift bikes:
 * - Always 'fzn-turbo' (starter bike)
 * - Plus any bike whose Rank tier has been claimed or reached by Total Score
 */
function getEarnedRankGiftBikes(claimedRankIds: string[], totalScore: number): GarageBikeId[] {
  const allowed = new Set<GarageBikeId>(['fzn-turbo']);
  for (const tier of RANK_TIERS) {
    if (tier.rewardBikeId && (claimedRankIds.includes(tier.id) || totalScore >= tier.minScore)) {
      allowed.add(tier.rewardBikeId);
    }
  }
  return Array.from(allowed);
}

export default function App() {
  const [rewards, setRewards] = useState<RewardsState>(() => loadRewardsState());
  const rewardsRef = useRef<RewardsState>(rewards);
  rewardsRef.current = rewards;

  // Step 8: Persistent Daily & Weekly Missions state (auto-refreshes at midnight 12:00 AM)
  const [missions, setMissions] = useState<MissionsState>(() =>
    loadMissionsState(rewards.walletCoins)
  );
  const missionsRef = useRef<MissionsState>(missions);
  missionsRef.current = missions;

  const initial = loadSavedProgress(rewards.ownedBikes);

  const [screen, setScreen] = useState<ScreenState>('HOME');
  const [gameMode, setGameMode] = useState<GameMode>('level');
  const gameModeRef = useRef<GameMode>(gameMode);
  gameModeRef.current = gameMode;
  const [highScore, setHighScore] = useState<number>(initial.highScore);
  const [bestEndlessDistance, setBestEndlessDistance] = useState<number>(() =>
    loadBestEndlessDistance()
  );
  const bestEndlessDistanceRef = useRef<number>(bestEndlessDistance);
  bestEndlessDistanceRef.current = bestEndlessDistance;
  const [maxCompletedLevel, setMaxCompletedLevel] = useState<number>(
    initial.maxCompletedLevel
  );
  const [selectedBike, setSelectedBike] = useState<BikeId>(initial.selectedBike);
  const [currentLevelId, setCurrentLevelId] = useState<number>(
    Math.min(5, initial.maxCompletedLevel + 1)
  );
  const [showSwipeHint] = useState<boolean>(!initial.hasSeenSwipeHint);
  const [selectedWeather, setSelectedWeather] = useState<WeatherType>(() => loadSavedWeather());
  const [isLoadingApp, setIsLoadingApp] = useState<boolean>(true);

  const [shouldAutoShowDaily, setShouldAutoShowDaily] = useState<boolean>(true);

  const [shop, setShop] = useState<ShopState>(() => loadShopState());
  const shopRef = useRef<ShopState>(shop);
  shopRef.current = shop;

  const [rank, setRank] = useState<RankState>(() => loadRankState(initial.highScore));
  const rankRef = useRef<RankState>(rank);
  rankRef.current = rank;
  const [rankConfettiKey, setRankConfettiKey] = useState(0);

  const [achievements, setAchievements] = useState<AchievementsState>(() =>
    loadAchievementsState({
      totalCoins: missions.totalCoinsEarned,
      streakDays: rewards.dailyStreakDay,
      rankScore: rank.totalScore,
    })
  );
  const achievementsRef = useRef<AchievementsState>(achievements);
  achievementsRef.current = achievements;

  // Season 1 Battle Pass ("KARACHI KA KING") state with automatic Daily Login +100 XP
  const [battlePass, setBattlePass] = useState<BattlePassState>(() => loadBattlePassState());
  const battlePassRef = useRef<BattlePassState>(battlePass);
  battlePassRef.current = battlePass;

  // Universal Per-Bike Custom System State (100% Firebase Firestore)
  const [bikeCustomState, setBikeCustomState] = useState<BikeCustomState>(() =>
    loadBikeCustomState()
  );
  const bikeCustomStateRef = useRef<BikeCustomState>(bikeCustomState);
  bikeCustomStateRef.current = bikeCustomState;

  // Real Firebase Auth Profile + Firestore Cloud Sync State
  const [profile, setProfile] = useState<PlayerProfileState>(() => loadLocalProfile());
  const profileRef = useRef<PlayerProfileState>(profile);
  profileRef.current = profile;

  // Cumulative real completed missions count for the live Mission Leaderboard
  const [totalMissionsCompleted, setTotalMissionsCompleted] = useState<number>(() => {
    const claimedDaily = Object.values(missions.dailyClaimed).filter(Boolean).length;
    const claimedWeekly = Object.values(missions.weeklyClaimed).filter(Boolean).length;
    const claimedRp =
      (battlePass.rpMissionDailyClaimed?.length ?? 0) +
      (battlePass.rpMissionWeeklyClaimed?.length ?? 0) +
      (battlePass.rpMissionSeasonClaimed?.length ?? 0);
    return loadTotalMissionsCompleted(claimedDaily + claimedWeekly + claimedRp);
  });
  const totalMissionsCompletedRef = useRef<number>(totalMissionsCompleted);
  totalMissionsCompletedRef.current = totalMissionsCompleted;

  // Live Top 3 Conqueror Slots for the active 30-day Season (from Firestore /conquerorSlots)
  const [conquerorSlots, setConquerorSlots] = useState<ConquerorSlotRecord[]>([]);
  const conquerorClaimInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    const season = getCurrentConquerorSeasonInfo();
    const unsub = subscribeConquerorSeasonSlots(season.seasonNumber, (slots) => {
      setConquerorSlots(slots);
    });
    return () => unsub();
  }, []);

  // Weekly Tournament State (Monday 00:00 -> Sunday 24:00 UTC, 100% Firebase Firestore)
  const [activeTournamentWeekId, setActiveTournamentWeekId] = useState<string>(
    () => getCurrentTournamentWeekInfo().weekId
  );
  const [tournamentEntries, setTournamentEntries] = useState<WeeklyTournamentEntry[]>([]);
  const [tournamentLoading, setTournamentLoading] = useState<boolean>(true);
  const [tournamentError, setTournamentError] = useState<string | null>(null);
  const [lastWeekWinnerName, setLastWeekWinnerName] = useState<string | null>(null);
  const [tournamentClaimedWeeks, setTournamentClaimedWeeks] = useState<string[]>([]);
  const tournamentClaimedWeeksRef = useRef<string[]>(tournamentClaimedWeeks);
  tournamentClaimedWeeksRef.current = tournamentClaimedWeeks;
  const [tournamentResultOutcome, setTournamentResultOutcome] =
    useState<TournamentSettlementOutcome | null>(null);
  const tournamentSettlementInFlightRef = useRef<string | null>(null);

  // Live subscription to the active week's tournament leaderboard
  useEffect(() => {
    setTournamentLoading(true);
    setTournamentError(null);
    const unsub = subscribeWeeklyTournament(
      activeTournamentWeekId,
      (entries) => {
        setTournamentEntries(entries);
        setTournamentLoading(false);
        setTournamentError(null);
      },
      (err) => {
        setTournamentLoading(false);
        setTournamentError(err);
      }
    );
    return () => unsub();
  }, [activeTournamentWeekId]);

  // Watch for Monday 12:00 AM rollover automatically even if player keeps the game open
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentWeekId = getCurrentTournamentWeekInfo().weekId;
      setActiveTournamentWeekId((prev) => (prev !== currentWeekId ? currentWeekId : prev));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const pushRealLeaderboard = useCallback(
    (overrides?: {
      uid?: string;
      name?: string;
      flag?: string;
      isGuest?: boolean;
      coins?: number;
      level?: number;
      missionScore?: number;
      endlessScore?: number;
      deltaMissionScore?: number;
      deltaEndlessScore?: number;
      missionsCompleted?: number;
      endlessDistance?: number;
      equippedFrame?: ProfileFrameId;
      totalScore?: number;
      conquerorSeasonNumber?: number;
      conquerorSeasonScore?: number;
      conquerorSlotNumber?: number;
      conquerorSeasonLabel?: string;
      conquerorReachedAt?: number;
      equippedTitleId?: string | null;
    }) => {
      const prof = profileRef.current;
      const curRank = rankRef.current;
      const isGuest =
        overrides?.isGuest !== undefined ? overrides.isGuest : prof.mode === 'guest';
      const uid =
        overrides?.uid ??
        (prof.mode === 'firebase'
          ? prof.uid
          : prof.mode === 'guest' && prof.hasChosenAccount
            ? prof.uid
            : null);
      if (!uid) return;
      const effectiveLabel = isGuest
        ? ''
        : (overrides?.conquerorSeasonLabel ??
          (curRank.equippedConquerorSeasonLabel ||
            curRank.conquerorSeasonTitles[curRank.conquerorSeasonTitles.length - 1] ||
            ''));
      const effectiveTitleId =
        overrides?.equippedTitleId !== undefined
          ? overrides.equippedTitleId ?? ''
          : achievementsRef.current.equippedTitleId ?? '';
      void syncPlayerToLeaderboard({
        uid,
        name: overrides?.name ?? prof.name,
        flag: overrides?.flag ?? prof.flag,
        isGuest,
        coins: overrides?.coins ?? rewardsRef.current.walletCoins,
        level: overrides?.level ?? prof.playerLevel,
        missionScore: overrides?.missionScore,
        endlessScore: overrides?.endlessScore,
        deltaMissionScore: overrides?.deltaMissionScore,
        deltaEndlessScore: overrides?.deltaEndlessScore,
        missionsCompleted: overrides?.missionsCompleted ?? totalMissionsCompletedRef.current,
        endlessDistance: overrides?.endlessDistance ?? bestEndlessDistanceRef.current,
        equippedFrame: overrides?.equippedFrame ?? curRank.equippedFrame,
        totalScore: overrides?.totalScore ?? curRank.totalScore,
        conquerorSeasonNumber: overrides?.conquerorSeasonNumber ?? curRank.conquerorSeasonNumber,
        conquerorSeasonScore: overrides?.conquerorSeasonScore ?? curRank.conquerorSeasonScore,
        conquerorSlotNumber: isGuest
          ? 0
          : (overrides?.conquerorSlotNumber ?? curRank.conquerorSlotNumber),
        conquerorSeasonLabel: effectiveLabel,
        conquerorReachedAt: overrides?.conquerorReachedAt ?? curRank.conquerorReachedAt,
        equippedTitleId: effectiveTitleId,
      });
    },
    []
  );

  const highScoreRef = useRef<number>(highScore);
  highScoreRef.current = highScore;
  const maxCompletedLevelRef = useRef<number>(maxCompletedLevel);
  maxCompletedLevelRef.current = maxCompletedLevel;
  const selectedBikeRef = useRef<BikeId>(selectedBike);
  selectedBikeRef.current = selectedBike;
  const selectedWeatherRef = useRef<WeatherType>(selectedWeather);
  selectedWeatherRef.current = selectedWeather;
  const bikeLockFixMigratedRef = useRef<boolean>(true);
  const hasSeenSwipeHintRef = useRef<boolean>(!showSwipeHint);

  const cloudDocExistsRef = useRef<boolean>(false);
  const cloudSyncInFlightRef = useRef<boolean>(false);
  const inFlightCloudSavePromiseRef = useRef<Promise<boolean> | null>(null);
  const lastCloudSaveErrorRef = useRef<Error | null>(null);
  const pendingResyncRef = useRef<boolean>(false);
  const saveDebounceTimerRef = useRef<number | null>(null);
  const localWriteVersionRef = useRef<number>(0);
  const lastSyncedWriteVersionRef = useRef<number>(0);
  const lastWriteCompletedAtRef = useRef<number>(0);
  const lastHydratedUidRef = useRef<string | null>(null);
  const inFlightFirebaseAuthRef = useRef<{
    uid: string;
    promise: Promise<void>;
    error: unknown | null;
  } | null>(null);
  const firebaseServerConnectedRef = useRef<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Blocks Home Screen on startup until Firebase Auth + Firestore getDoc load (or Guest Mobile Storage load) finishes
  const [authInitDone, setAuthInitDone] = useState<boolean>(false);
  const [googleStartupError, setGoogleStartupError] = useState<string | null>(null);

  const [cloudSyncStatus, setCloudSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'guest'>(
    () => (typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'guest')
  );
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);

  const showWelcomeBanner = useCallback((msg: string) => {
    setWelcomeBanner(msg);
    window.setTimeout(() => {
      setWelcomeBanner((cur) => (cur === msg ? null : cur));
    }, 3500);
  }, []);

  const syncNowToCloudRef = useRef<(force?: boolean, allowInitialCreate?: boolean) => Promise<boolean>>(
    async () => false
  );
  const getFullLocalSnapshotRef = useRef<() => FullLocalGameSnapshot | null>(() => null);

  /** Immediately saves active account data: Guest -> Mobile Storage (localStorage), Google/Firebase -> Firestore users/{UID} */
  const markCloudDirty = useCallback(() => {
    const curProfile = profileRef.current;

    // 1. GUEST ACCOUNT -> Save IMMEDIATELY to Mobile Storage (localStorage), NEVER Firebase
    if (curProfile.mode === 'guest') {
      if (!curProfile.hasChosenAccount) return;
      const snap = getFullLocalSnapshotRef.current();
      if (snap) {
        const guestId = curProfile.uid || getOrCreateGuestId();
        saveGuestSnapshotToStorage(guestId, snap);
      }
      return;
    }

    // 2. GOOGLE / FIREBASE ACCOUNT -> Save IMMEDIATELY to Firestore users/{UID} (ONLY after initial getDoc hydration!)
    if (curProfile.mode !== 'firebase' || !curProfile.uid) return;
    if (lastHydratedUidRef.current !== curProfile.uid) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setCloudSyncStatus('offline');
      return;
    }
    localWriteVersionRef.current += 1;
    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }
    // Immediate microtask coalescing so multi-state updates in the same tick become 1 immediate setDoc(..., { merge: true })
    saveDebounceTimerRef.current = window.setTimeout(() => {
      saveDebounceTimerRef.current = null;
      void syncNowToCloudRef.current(true, false);
    }, 0);
  }, []);

  const incrementMissionsCompleted = useCallback(() => {
    const next = totalMissionsCompletedRef.current + 1;
    totalMissionsCompletedRef.current = next;
    setTotalMissionsCompleted(next);
    markCloudDirty();
    pushRealLeaderboard({ missionsCompleted: next });
  }, [markCloudDirty, pushRealLeaderboard]);

  const commitProfile = useCallback(
    (next: PlayerProfileState) => {
      profileRef.current = next;
      setProfile(next);
      if (next.mode === 'firebase' || (next.mode === 'guest' && next.hasChosenAccount)) {
        markCloudDirty();
      }
    },
    [markCloudDirty]
  );

  // Level Up Celebration Modal state ("Level Up! You Are Now Level X" + 50 Coins Reward)
  const [levelUpNotification, setLevelUpNotification] = useState<{
    newLevel: number;
    coinsRewarded: number;
  } | null>(null);

  // Non-blocking 3-second top banner queue for newly unlocked Achievements
  const [achievementToastQueue, setAchievementToastQueue] = useState<AchievementSpec[]>([]);
  const activeAchievementToast = achievementToastQueue[0] ?? null;
  // Celebration popup queue ("Achievement Unlocked! You Got Title - [Title Name] + [Gift]")
  const [pendingAchievementPopups, setPendingAchievementPopups] = useState<AchievementSpec[]>([]);

  useEffect(() => {
    if (!activeAchievementToast) return;
    sound.playMissionComplete();
    const timer = window.setTimeout(() => {
      setAchievementToastQueue((prev) => prev.slice(1));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [activeAchievementToast]);

  const commitRewards = useCallback(
    (next: RewardsState) => {
      const prevCoins = rewardsRef.current.walletCoins;
      rewardsRef.current = next;
      saveRewardsState(next);
      setRewards(next);
      markCloudDirty();
      if (next.walletCoins > prevCoins) {
        pushRealLeaderboard({ coins: next.walletCoins });
      }
    },
    [markCloudDirty, pushRealLeaderboard]
  );

  const commitMissions = useCallback(
    (next: MissionsState) => {
      missionsRef.current = next;
      saveMissionsState(next);
      setMissions(next);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const commitShop = useCallback(
    (next: ShopState) => {
      shopRef.current = next;
      saveShopState(next);
      setShop(next);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const commitRank = useCallback(
    (next: RankState) => {
      rankRef.current = next;
      saveRankState(next);
      setRank(next);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const commitAchievements = useCallback(
    (next: AchievementsState) => {
      achievementsRef.current = next;
      saveAchievementsState(next);
      setAchievements(next);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const commitBattlePass = useCallback(
    (next: BattlePassState) => {
      battlePassRef.current = next;
      saveBattlePassState(next);
      setBattlePass(next);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  // Automatically end expired 2-Month (60-Day) Royal Pass and start a fresh Royal Pass season
  useEffect(() => {
    const checkRollover = () => {
      const { next, rolledOver } = checkAndRolloverBattlePassSeason(battlePassRef.current);
      if (rolledOver) {
        commitBattlePass(next);
      }
    };
    checkRollover();
    const id = window.setInterval(checkRollover, 60_000);
    return () => window.clearInterval(id);
  }, [commitBattlePass]);

  const getFullLocalSnapshot = useCallback((): FullLocalGameSnapshot => {
    return {
      profile: profileRef.current,
      highScore: highScoreRef.current,
      bestEndlessDistance: bestEndlessDistanceRef.current,
      totalMissionsCompleted: totalMissionsCompletedRef.current,
      maxCompletedLevel: maxCompletedLevelRef.current,
      selectedBike: selectedBikeRef.current,
      selectedWeather: selectedWeatherRef.current,
      rewards: rewardsRef.current,
      missions: missionsRef.current,
      shop: shopRef.current,
      rank: rankRef.current,
      achievements: achievementsRef.current,
      battlePass: battlePassRef.current,
      bikeCustomState: bikeCustomStateRef.current,
      tournamentClaimedWeeks: tournamentClaimedWeeksRef.current,
      bikeLockFixMigrated: bikeLockFixMigratedRef.current,
      hasSeenSwipeHint: hasSeenSwipeHintRef.current,
    };
  }, []);

  getFullLocalSnapshotRef.current = getFullLocalSnapshot;

  /** Immediately saves current state strictly to Firebase Firestore `/users/{uid}` using merge: true and awaits server confirmation */
  const syncNowToCloud = useCallback(
    async (_force = true, allowInitialCreate = false): Promise<boolean> => {
      const curProfile = profileRef.current;
      if (curProfile.mode !== 'firebase' || !curProfile.uid) {
        setCloudSyncStatus(
          curProfile.mode === 'guest'
            ? 'guest'
            : typeof navigator !== 'undefined' && !navigator.onLine
              ? 'offline'
              : 'guest'
        );
        return false;
      }
      // CRITICAL GUARD: NEVER write to users/{UID} before getDoc(users/{UID}) has finished for this UID!
      if (!allowInitialCreate && lastHydratedUidRef.current !== curProfile.uid) {
        return false;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setCloudSyncStatus('offline');
        return false;
      }
      if (cloudSyncInFlightRef.current) {
        pendingResyncRef.current = true;
        if (allowInitialCreate && inFlightCloudSavePromiseRef.current) {
          return await inFlightCloudSavePromiseRef.current;
        }
        return false;
      }

      if (saveDebounceTimerRef.current !== null) {
        window.clearTimeout(saveDebounceTimerRef.current);
        saveDebounceTimerRef.current = null;
      }

      const writeVersion = localWriteVersionRef.current;
      cloudSyncInFlightRef.current = true;
      lastCloudSaveErrorRef.current = null;
      setCloudSyncStatus('syncing');

      const saveTask = (async (): Promise<boolean> => {
        try {
          const ok = await pushCloudSave(
            curProfile.uid!,
            getFullLocalSnapshot(),
            cloudDocExistsRef.current
          );
          if (ok) {
            cloudDocExistsRef.current = true;
            firebaseServerConnectedRef.current = true;
            lastSyncedWriteVersionRef.current = Math.max(
              lastSyncedWriteVersionRef.current,
              writeVersion
            );
            lastWriteCompletedAtRef.current = Date.now();
            setCloudSyncStatus('synced');
          } else {
            setCloudSyncStatus('offline');
          }
          return ok;
        } catch (err) {
          const errCode =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code ?? 'unknown')
              : 'unknown';
          const normalizedErr =
            err instanceof Error ? err : new Error(`Firebase error (${errCode}): ${String(err)}`);
          lastCloudSaveErrorRef.current = normalizedErr;
          console.error(
            `[Google Save FAILED] code=${errCode} | uid=${curProfile.uid} | message=${normalizedErr.message}`,
            err
          );
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            setCloudSyncStatus('offline');
          }
          return false;
        } finally {
          cloudSyncInFlightRef.current = false;
          inFlightCloudSavePromiseRef.current = null;
          if (
            pendingResyncRef.current ||
            localWriteVersionRef.current > lastSyncedWriteVersionRef.current
          ) {
            pendingResyncRef.current = false;
            if (typeof navigator === 'undefined' || navigator.onLine) {
              void syncNowToCloudRef.current(true, false);
            }
          }
        }
      })();

      inFlightCloudSavePromiseRef.current = saveTask;
      return await saveTask;
    },
    [getFullLocalSnapshot]
  );

  syncNowToCloudRef.current = syncNowToCloud;

  /** Hydrate 100% of game state strictly from Firebase Firestore Cloud Save document (`/users/{uid}`) */
  const hydrateFromCloudDoc = useCallback(
    (
      cloud: PlayerCloudSaveDoc,
      authUser: { uid: string; name: string; email: string; photoUrl: string; provider: 'google' | 'facebook' }
    ): { needsSchemaUpgrade: boolean } => {
      const nextLevel = Math.max(0, Math.min(5, Math.floor(cloud.maxCompletedLevel || 0)));
      const cloudTotalScoreForLvl = Math.max(0, Math.floor(cloud.totalScore || 0));
      const legacyCareerLevel = getPlayerLevel(cloudTotalScoreForLvl, nextLevel);
      const rawCloudLevel =
        typeof cloud.playerLevel === 'number' && Number.isFinite(cloud.playerLevel)
          ? cloud.playerLevel
          : typeof cloud.level === 'number' && Number.isFinite(cloud.level)
            ? cloud.level
            : null;
      const hydratedPlayerLevel =
        rawCloudLevel !== null && rawCloudLevel >= 1
          ? Math.max(1, Math.min(99, Math.floor(rawCloudLevel)))
          : legacyCareerLevel;
      const rawCloudXp =
        typeof cloud.playerXp === 'number' && Number.isFinite(cloud.playerXp)
          ? cloud.playerXp
          : typeof cloud.xp === 'number' && Number.isFinite(cloud.xp)
            ? cloud.xp
            : null;
      const hydratedPlayerXp =
        rawCloudXp !== null && rawCloudXp >= 0
          ? Math.max(0, Math.min(1000, Math.floor(rawCloudXp)))
          : 0;
      const hydratedTotalWins =
        typeof cloud.totalWins === 'number' &&
        Number.isFinite(cloud.totalWins) &&
        cloud.totalWins >= 0
          ? Math.floor(cloud.totalWins)
          : Math.max(0, Math.floor(cloud.maxCompletedLevel || 0));

      // Always prefer real Google display name if stored cloud name was blank or generic Guest/Karachi Rider
      const rawCloudName = (cloud.name || '').trim();
      const isGenericName =
        !rawCloudName ||
        rawCloudName.toLowerCase() === 'guest' ||
        rawCloudName.toLowerCase() === 'guest rider' ||
        rawCloudName.toLowerCase() === 'karachi rider';
      const resolvedName =
        !isGenericName
          ? rawCloudName
          : (authUser.name || authUser.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40);

      const nextProfile: PlayerProfileState = {
        mode: 'firebase',
        uid: authUser.uid,
        name: resolvedName,
        flag: cloud.flag || '🇵🇰',
        photoUrl: cloud.photoUrl || authUser.photoUrl || '',
        email: authUser.email || cloud.email || '',
        provider: authUser.provider,
        totalGames: Math.max(0, Math.floor(cloud.totalGames || 0)),
        totalWins: hydratedTotalWins,
        totalDistance: Math.max(0, Math.floor(cloud.totalDistance || 0)),
        playerLevel: hydratedPlayerLevel,
        playerXp: hydratedPlayerXp,
        hasChosenAccount: true,
      };
      profileRef.current = nextProfile;
      setProfile(nextProfile);

      const nextBest = Math.max(0, Math.floor(cloud.bestScore || 0));
      highScoreRef.current = nextBest;
      setHighScore(nextBest);

      const nextEndless = Math.max(0, Math.floor(cloud.bestEndlessDistance || 0));
      bestEndlessDistanceRef.current = nextEndless;
      setBestEndlessDistance(nextEndless);

      maxCompletedLevelRef.current = nextLevel;
      setMaxCompletedLevel(nextLevel);
      setCurrentLevelId(Math.min(5, nextLevel + 1));

      const nextWeather: WeatherType =
        cloud.selectedWeather === 'sunny' ||
        cloud.selectedWeather === 'rainy' ||
        cloud.selectedWeather === 'night'
          ? cloud.selectedWeather
          : 'night';
      selectedWeatherRef.current = nextWeather;
      setSelectedWeather(nextWeather);

      const cloudTotalScore = Math.max(0, Math.floor(cloud.totalScore || 0));
      const validRankIds = new Set([
        'bronze',
        'silver',
        'gold',
        'platinum',
        'diamond',
        'crown',
        'conqueror',
      ]);
      const cloudClaimedRankIds = Array.isArray(cloud.claimedRankIds)
        ? Array.from(
            new Set(
              cloud.claimedRankIds.filter((id) => validRankIds.has(id))
            )
          )
        : [];
      const rankGiftBikes = getEarnedRankGiftBikes(cloudClaimedRankIds, cloudTotalScore);

      // One-time cloud migration stored strictly in Firestore (zero localStorage)
      const needsCloudBikeLockMigration = cloud.bikeLockFixMigrated !== true;
      bikeLockFixMigratedRef.current = true;
      hasSeenSwipeHintRef.current = Boolean(cloud.hasSeenSwipeHint);

      const rawCloudBikesSource =
        Array.isArray(cloud.ownedBikes) && cloud.ownedBikes.length > 0
          ? cloud.ownedBikes
          : Array.isArray(cloud.bikes)
            ? cloud.bikes
            : [];
      const normalizedCloudOwned: BikeId[] = needsCloudBikeLockMigration
        ? rankGiftBikes
        : Array.from(
            new Set<BikeId>([
              'fzn-turbo',
              ...rankGiftBikes,
              ...rawCloudBikesSource.map((id) => normalizeBikeId(id)),
            ])
          );

      // Strictly validate selectedBike against owned bikes so a locked bike can NEVER be equipped
      const rawCloudBike = cloud.selectedBike ? normalizeBikeId(cloud.selectedBike) : 'fzn-turbo';
      const validSelectedBike: GarageBikeId = normalizedCloudOwned.includes(rawCloudBike)
        ? rawCloudBike
        : 'fzn-turbo';
      selectedBikeRef.current = validSelectedBike;
      setSelectedBike(validSelectedBike);

      const cloudDiamonds =
        typeof cloud.diamonds === 'number' && Number.isFinite(cloud.diamonds) && cloud.diamonds >= 0
          ? Math.floor(cloud.diamonds)
          : 15;

      const nextRewards: RewardsState = {
        walletCoins: Math.max(0, Math.floor(cloud.coins || 0)),
        diamonds: cloudDiamonds,
        dailyStreakDay: Math.max(0, Math.min(7, Math.floor(cloud.dailyStreakDay || 0))),
        lastDailyClaimDate: cloud.lastDailyClaimDate || null,
        lastFreeSpinAt: Math.max(0, Math.floor(cloud.lastFreeSpinAt || 0)),
        ownedBikes: normalizedCloudOwned,
        superBikeTrialRuns: Math.max(0, Math.floor(cloud.superBikeTrialRuns || 0)),
        bonusInventory: {
          shield: Math.max(0, Math.floor(cloud.bonusInventory?.shield || 0)),
          magnet: Math.max(0, Math.floor(cloud.bonusInventory?.magnet || 0)),
          nitro: Math.max(0, Math.floor(cloud.bonusInventory?.nitro || 0)),
          petrolFull: Math.max(0, Math.floor(cloud.bonusInventory?.petrolFull || 0)),
          extraHeart: Math.max(0, Math.floor(cloud.bonusInventory?.extraHeart || 0)),
        },
      };
      rewardsRef.current = nextRewards;
      setRewards(nextRewards);

      const rawCloudSkins = Array.isArray(cloud.ownedSkins) ? cloud.ownedSkins : [];
      const nextOwnedSkins: BikeSkinId[] = rawCloudSkins.includes('default')
        ? rawCloudSkins
        : ['default', ...rawCloudSkins];
      const nextShop: ShopState = {
        ownedSkins: nextOwnedSkins,
        equippedSkin:
          cloud.equippedSkin && nextOwnedSkins.includes(cloud.equippedSkin)
            ? cloud.equippedSkin
            : 'default',
        starterPackClaimed: Boolean(cloud.starterPackClaimed),
        hasVisitedShop: Boolean(cloud.hasVisitedShop),
      };
      shopRef.current = nextShop;
      setShop(nextShop);

      const currentSeason = getCurrentConquerorSeasonInfo();
      const cloudConquerorTitles = Array.isArray(cloud.conquerorSeasonTitles)
        ? Array.from(
            new Set(
              cloud.conquerorSeasonTitles
                .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                .map((s) => s.trim().slice(0, 40))
            )
          ).slice(0, 20)
        : [];
      const cloudConquerorSeasonNumber =
        typeof cloud.conquerorSeasonNumber === 'number' &&
        Number.isFinite(cloud.conquerorSeasonNumber) &&
        cloud.conquerorSeasonNumber >= 1
          ? Math.floor(cloud.conquerorSeasonNumber)
          : currentSeason.seasonNumber;
      const cloudConquerorSeasonScore =
        typeof cloud.conquerorSeasonScore === 'number' &&
        Number.isFinite(cloud.conquerorSeasonScore) &&
        cloud.conquerorSeasonScore >= 0
          ? Math.floor(cloud.conquerorSeasonScore)
          : currentSeason.seasonNumber === 1
            ? cloudTotalScore
            : 0;
      const cloudConquerorSlotNumber =
        typeof cloud.conquerorSlotNumber === 'number' &&
        (cloud.conquerorSlotNumber === 1 ||
          cloud.conquerorSlotNumber === 2 ||
          cloud.conquerorSlotNumber === 3)
          ? cloud.conquerorSlotNumber
          : 0;
      const cloudConquerorReachedAt =
        typeof cloud.conquerorReachedAt === 'number' && cloud.conquerorReachedAt > 0
          ? Math.floor(cloud.conquerorReachedAt)
          : 0;

      // Only genuine Top 3 Conqueror winners (who earned a Season Conqueror title/slot) keep the Conqueror Frame
      const hasEarnedTop3ConquerorFrame =
        cloudConquerorTitles.length > 0 || cloudConquerorSlotNumber > 0;

      // Clean out any legacy pre-150k conqueror claim so 150,000 Score rule applies accurately
      const sanitizedClaimedRankIds =
        cloudTotalScore < CONQUEROR_MIN_SCORE && !hasEarnedTop3ConquerorFrame
          ? cloudClaimedRankIds.filter((id) => id !== 'conqueror')
          : cloudClaimedRankIds;

      const cloudUnlockedFrames = Array.isArray(cloud.unlockedFrames)
        ? Array.from(
            new Set(
              cloud.unlockedFrames.filter(
                (f): f is Exclude<ProfileFrameId, 'none'> =>
                  f === 'platinum' ||
                  f === 'diamond' ||
                  f === 'crown' ||
                  f === 'weekly-king' ||
                  (f === 'conqueror' && hasEarnedTop3ConquerorFrame)
              )
            )
          )
        : [];
      if (hasEarnedTop3ConquerorFrame && !cloudUnlockedFrames.includes('conqueror')) {
        cloudUnlockedFrames.push('conqueror');
      }
      // Derive Platinum/Diamond/Crown frames from claimed rank tiers (NEVER auto-grant Conqueror frame without Top 3 slot!)
      for (const tier of RANK_TIERS) {
        if (
          tier.id !== 'conqueror' &&
          tier.rewardFrameId &&
          sanitizedClaimedRankIds.includes(tier.id) &&
          !cloudUnlockedFrames.includes(tier.rewardFrameId)
        ) {
          cloudUnlockedFrames.push(tier.rewardFrameId);
        }
      }
      const rawEquippedFrame = cloud.equippedFrame ?? 'none';
      const safeEquippedFrame: ProfileFrameId =
        rawEquippedFrame !== 'none' &&
        (rawEquippedFrame === 'platinum' ||
          rawEquippedFrame === 'diamond' ||
          rawEquippedFrame === 'crown' ||
          rawEquippedFrame === 'conqueror' ||
          rawEquippedFrame === 'weekly-king') &&
        cloudUnlockedFrames.includes(rawEquippedFrame)
          ? rawEquippedFrame
          : 'none';

      const equippedConquerorSeasonLabel =
        typeof cloud.equippedConquerorSeasonLabel === 'string' &&
        cloud.equippedConquerorSeasonLabel.trim().length > 0
          ? cloud.equippedConquerorSeasonLabel.trim().slice(0, 40)
          : cloudConquerorTitles[cloudConquerorTitles.length - 1] || '';

      const nextRank: RankState = syncRankWithCurrentSeason({
        totalScore: cloudTotalScore,
        claimedRankIds: sanitizedClaimedRankIds,
        pendingRankUps: [],
        unlockedFrames: cloudUnlockedFrames,
        equippedFrame: safeEquippedFrame,
        unlockedNumberPlate:
          Boolean(cloud.unlockedNumberPlate) || sanitizedClaimedRankIds.includes('platinum'),
        conquerorSeasonNumber: cloudConquerorSeasonNumber,
        conquerorSeasonScore: cloudConquerorSeasonScore,
        conquerorSlotNumber: cloudConquerorSlotNumber,
        conquerorReachedAt: cloudConquerorReachedAt,
        conquerorSeasonTitles: cloudConquerorTitles,
        equippedConquerorSeasonLabel,
      });
      rankRef.current = nextRank;
      setRank(nextRank);

      const sanitizedAch = sanitizeHydratedAchievementsState(cloud.achievementsState, {
        totalGames: nextProfile.totalGames,
        totalWins: nextProfile.totalWins,
        totalDistance: nextProfile.totalDistance,
        totalCoins: nextRewards.walletCoins,
        totalDiamonds: cloudDiamonds,
        rankScore: cloudTotalScore,
        dailyMissionsCompleted: Math.max(0, Math.floor(cloud.totalMissionsCompleted || 0)),
        streakDays: nextRewards.dailyStreakDay,
      });
      const loginStreakRes = recordDailyLoginForAchievements(sanitizedAch);
      const loginStreakChanged = loginStreakRes.next !== sanitizedAch;
      let hydratedAch = loginStreakRes.next;
      if (loginStreakRes.newlyUnlocked.length > 0) {
        const toGrant = loginStreakRes.newlyUnlocked.filter(
          (spec) => !hydratedAch.claimedIds.includes(spec.id)
        );
        if (toGrant.length > 0) {
          let bonusCoins = 0;
          let bonusDiamonds = 0;
          const nextOwned = [...nextRewards.ownedBikes];
          const nextFrames = [...nextRank.unlockedFrames];
          const nextClaimed = [...hydratedAch.claimedIds];
          const nextTitles = [...hydratedAch.unlockedTitles];
          for (const spec of toGrant) {
            if (nextClaimed.includes(spec.id)) continue;
            nextClaimed.push(spec.id);
            if (!nextTitles.includes(spec.titleName)) nextTitles.push(spec.titleName);
            bonusCoins += spec.rewardCoins;
            bonusDiamonds += spec.rewardDiamonds;
            if (spec.rewardGoldenBike && !nextOwned.includes('golden-aura')) {
              nextOwned.push('golden-aura');
            }
            if (spec.rewardFrameId && !nextFrames.includes(spec.rewardFrameId)) {
              nextFrames.push(spec.rewardFrameId);
            }
          }
          if (bonusCoins > 0 || bonusDiamonds > 0 || nextOwned.length !== nextRewards.ownedBikes.length) {
            const boostedRewards: RewardsState = {
              ...nextRewards,
              walletCoins: nextRewards.walletCoins + bonusCoins,
              diamonds: (nextRewards.diamonds ?? 0) + bonusDiamonds,
              ownedBikes: nextOwned,
            };
            rewardsRef.current = boostedRewards;
            setRewards(boostedRewards);
          }
          if (nextFrames.length !== nextRank.unlockedFrames.length) {
            const boostedRank: RankState = { ...nextRank, unlockedFrames: nextFrames };
            rankRef.current = boostedRank;
            setRank(boostedRank);
          }
          hydratedAch = {
            ...hydratedAch,
            claimedIds: nextClaimed,
            unlockedTitles: nextTitles,
          };
          setPendingAchievementPopups((prev) => {
            const seen = new Set(prev.map((a) => a.id));
            const additions = toGrant.filter((a) => !seen.has(a.id));
            return additions.length > 0 ? [...prev, ...additions] : prev;
          });
        }
      }
      achievementsRef.current = hydratedAch;
      setAchievements(hydratedAch);

      const freshMissionsBase = loadMissionsState(nextRewards.walletCoins);
      const syncedMissions =
        cloud.missionsState && cloud.missionsState.dailyProgress
          ? syncMissionsWithToday({
              ...freshMissionsBase,
              ...cloud.missionsState,
            })
          : freshMissionsBase;
      missionsRef.current = syncedMissions;
      setMissions(syncedMissions);

      const todayBp = getTodayBpKey();
      const weekBp = getWeekBpKey();
      let bpXp = Math.max(0, Math.floor(cloud.rpXp || 0));
      let bpLastLoginDate = cloud.rpLastLoginXpDate || null;
      let awardedDailyLoginXp = false;
      if (bpLastLoginDate !== todayBp) {
        bpXp += 100;
        bpLastLoginDate = todayBp;
        awardedDailyLoginXp = true;
      }

      const rawCloudJackets = Array.isArray(cloud.ownedJackets) ? cloud.ownedJackets : [];
      const hydratedOwnedJackets = Array.from(
        new Set<BpJacketId>([
          'none',
          ...rawCloudJackets,
          ...(cloud.equippedJacket && cloud.equippedJacket !== 'none'
            ? [cloud.equippedJacket]
            : []),
          ...(cloud.mythicSuitEarlyUnlocked ? ['king-jacket' as BpJacketId] : []),
        ])
      );
      const rawCloudCharSkins = Array.isArray(cloud.ownedCharacterSkins)
        ? cloud.ownedCharacterSkins
        : [];
      const hydratedOwnedCharSkins = Array.from(
        new Set<CharacterSkinId>([
          'default',
          ...rawCloudCharSkins,
          ...(cloud.dragonSkin ? ['dragon-rider' as CharacterSkinId] : []),
          ...(cloud.mythicSuitEarlyUnlocked ? ['karachi-king-mythic' as CharacterSkinId] : []),
          ...(cloud.equippedCharacterSkin && cloud.equippedCharacterSkin !== 'default'
            ? [cloud.equippedCharacterSkin]
            : []),
        ])
      );
      const hydratedCharSkin: CharacterSkinId =
        cloud.equippedCharacterSkin && hydratedOwnedCharSkins.includes(cloud.equippedCharacterSkin)
          ? cloud.equippedCharacterSkin
          : cloud.mythicSuitEarlyUnlocked
            ? 'karachi-king-mythic'
            : cloud.dragonSkin
              ? 'dragon-rider'
              : 'default';
      const hydratedHelmet: BpHelmetId = cloud.equippedHelmet || 'black-gold-helmet';
      const hydratedOwnedHelmets = Array.from(
        new Set<BpHelmetId>([
          'black-gold-helmet',
          ...(Array.isArray(cloud.ownedHelmets) ? cloud.ownedHelmets : []),
          ...(hydratedHelmet !== 'none' ? [hydratedHelmet] : []),
        ])
      );

      const hydratedBpRaw: BattlePassState = {
        xp: bpXp,
        isPremium: Boolean(cloud.rpIsPremium),
        isDiamondPremium: Boolean(cloud.rpIsDiamondPremium),
        mythicSuitEarlyUnlocked: Boolean(cloud.mythicSuitEarlyUnlocked),
        claimedFreeLevels: Array.isArray(cloud.rpClaimedFreeLevels) ? cloud.rpClaimedFreeLevels : [],
        claimedPremiumLevels: Array.isArray(cloud.rpClaimedPremiumLevels)
          ? cloud.rpClaimedPremiumLevels
          : [],
        seasonStartedAt: cloud.rpSeasonStartedAt || Date.now(),
        lastLoginXpDate: bpLastLoginDate,
        unlimitedPetrolUntil:
          typeof cloud.unlimitedPetrolUntil === 'number' && cloud.unlimitedPetrolUntil > 0
            ? cloud.unlimitedPetrolUntil
            : 0,
        cosmetics: {
          helmet: hydratedHelmet,
          trail: cloud.equippedTrail || 'none',
          jacket:
            cloud.equippedJacket && hydratedOwnedJackets.includes(cloud.equippedJacket)
              ? cloud.equippedJacket
              : 'none',
          characterSkin: hydratedCharSkin,
          dragonSkin: Boolean(cloud.dragonSkin) || hydratedCharSkin === 'dragon-rider',
          plateCode: cloud.rpPlateCode || undefined,
          title: cloud.rpTitle || undefined,
          horn:
            cloud.rpHorn === 'classic-horn' || cloud.rpHorn === 'thunder-horn'
              ? cloud.rpHorn
              : undefined,
        },
        ownedHelmets: hydratedOwnedHelmets,
        ownedTrails: Array.isArray(cloud.ownedTrails) ? cloud.ownedTrails : [],
        ownedJackets: hydratedOwnedJackets,
        ownedCharacterSkins: hydratedOwnedCharSkins,
        rpMissionDailyDate: todayBp,
        rpMissionDailyClaimed:
          cloud.rpMissionDailyDate === todayBp && Array.isArray(cloud.rpMissionDailyClaimed)
            ? cloud.rpMissionDailyClaimed
            : [],
        rpMissionWeeklyKey: weekBp,
        rpMissionWeeklyClaimed:
          cloud.rpMissionWeeklyKey === weekBp && Array.isArray(cloud.rpMissionWeeklyClaimed)
            ? cloud.rpMissionWeeklyClaimed
            : [],
        rpMissionSeasonClaimed: Array.isArray(cloud.rpMissionSeasonClaimed)
          ? cloud.rpMissionSeasonClaimed
          : [],
      };
      const { next: nextBp, rolledOver: bpSeasonRolledOver } = checkAndRolloverBattlePassSeason(hydratedBpRaw);
      battlePassRef.current = nextBp;
      setBattlePass(nextBp);

      const claimedDailyCount = Object.values(syncedMissions.dailyClaimed).filter(Boolean).length;
      const claimedWeeklyCount = Object.values(syncedMissions.weeklyClaimed).filter(Boolean).length;
      const claimedRpCount =
        (nextBp.rpMissionDailyClaimed?.length ?? 0) +
        (nextBp.rpMissionWeeklyClaimed?.length ?? 0) +
        (nextBp.rpMissionSeasonClaimed?.length ?? 0);
      const nextTotalMissions = Math.max(
        Math.floor(cloud.totalMissionsCompleted || 0),
        claimedDailyCount + claimedWeeklyCount + claimedRpCount
      );
      totalMissionsCompletedRef.current = nextTotalMissions;
      setTotalMissionsCompleted(nextTotalMissions);

      const hydratedBikeCustom = sanitizeBikeCustomState(cloud.bikeCustomState);
      bikeCustomStateRef.current = hydratedBikeCustom;
      setBikeCustomState(hydratedBikeCustom);

      const hydratedTournamentClaimedWeeks = Array.isArray(cloud.tournamentClaimedWeeks)
        ? Array.from(
            new Set(
              cloud.tournamentClaimedWeeks
                .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
                .map((w) => w.trim().slice(0, 16))
            )
          ).slice(-30)
        : [];
      tournamentClaimedWeeksRef.current = hydratedTournamentClaimedWeeks;
      setTournamentClaimedWeeks(hydratedTournamentClaimedWeeks);

      cloudDocExistsRef.current = true;
      firebaseServerConnectedRef.current = true;
      setCloudSyncStatus('synced');

      const missingNewSchemaFields =
        typeof cloud.diamonds !== 'number' ||
        typeof cloud.bestEndlessDistance !== 'number' ||
        typeof cloud.totalMissionsCompleted !== 'number' ||
        typeof cloud.totalWins !== 'number' ||
        typeof cloud.playerLevel !== 'number' ||
        typeof cloud.playerXp !== 'number' ||
        !Array.isArray(cloud.ownedJackets) ||
        !Array.isArray(cloud.ownedCharacterSkins) ||
        typeof cloud.equippedCharacterSkin !== 'string' ||
        typeof cloud.conquerorSeasonNumber !== 'number' ||
        typeof cloud.conquerorSeasonScore !== 'number' ||
        !Array.isArray(cloud.conquerorSeasonTitles) ||
        !Array.isArray(cloud.tournamentClaimedWeeks) ||
        !cloud.bikeCustomState ||
        typeof cloud.bikeCustomState !== 'object' ||
        cloud.bikeLockFixMigrated !== true;

      return {
        needsSchemaUpgrade:
          needsCloudBikeLockMigration ||
          awardedDailyLoginXp ||
          loginStreakChanged ||
          bpSeasonRolledOver ||
          missingNewSchemaFields,
      };
    },
    []
  );

  const resetInMemoryGameStateToFreshDefaults = useCallback(() => {
    const freshRewards = loadRewardsState();
    rewardsRef.current = freshRewards;
    setRewards(freshRewards);

    const freshMissions = loadMissionsState(0);
    missionsRef.current = freshMissions;
    setMissions(freshMissions);

    const freshShop = loadShopState();
    shopRef.current = freshShop;
    setShop(freshShop);

    const freshRank = loadRankState(0);
    rankRef.current = freshRank;
    setRank(freshRank);

    const freshAch = loadAchievementsState();
    achievementsRef.current = freshAch;
    setAchievements(freshAch);

    const freshBp = loadBattlePassState();
    battlePassRef.current = freshBp;
    setBattlePass(freshBp);

    const freshBikeCustom = loadBikeCustomState();
    bikeCustomStateRef.current = freshBikeCustom;
    setBikeCustomState(freshBikeCustom);

    highScoreRef.current = 0;
    setHighScore(0);
    bestEndlessDistanceRef.current = 0;
    setBestEndlessDistance(0);
    totalMissionsCompletedRef.current = 0;
    setTotalMissionsCompleted(0);
    maxCompletedLevelRef.current = 0;
    setMaxCompletedLevel(0);
    setCurrentLevelId(1);
    selectedBikeRef.current = 'fzn-turbo';
    setSelectedBike('fzn-turbo');
    selectedWeatherRef.current = 'night';
    setSelectedWeather('night');
    tournamentClaimedWeeksRef.current = [];
    setTournamentClaimedWeeks([]);
    setTournamentResultOutcome(null);
    bikeLockFixMigratedRef.current = true;
  }, []);

  /** Hydrate 100% of Guest state strictly from Mobile Storage (localStorage) — NEVER touches Firebase */
  const hydrateFromGuestSave = useCallback(
    (saved: GuestLocalSaveDoc, nameOverride?: string, flagOverride?: string) => {
      const nextName =
        nameOverride && nameOverride.trim().length > 0
          ? nameOverride.trim().slice(0, 40)
          : saved.name || 'Guest Rider';
      const nextFlag =
        flagOverride && flagOverride.trim().length > 0
          ? flagOverride.trim().slice(0, 16)
          : saved.flag || '🇵🇰';

      const guestProfile: PlayerProfileState = {
        mode: 'guest',
        uid: saved.guestId,
        name: nextName,
        flag: nextFlag,
        photoUrl: saved.photoUrl || '',
        email: '',
        provider: null,
        totalGames: saved.totalGames,
        totalWins: saved.totalWins,
        totalDistance: saved.totalDistance,
        playerLevel: saved.playerLevel,
        playerXp: saved.playerXp,
        hasChosenAccount: true,
      };
      profileRef.current = guestProfile;
      setProfile(guestProfile);

      rewardsRef.current = saved.rewards;
      setRewards(saved.rewards);

      missionsRef.current = saved.missions;
      setMissions(saved.missions);

      shopRef.current = saved.shop;
      setShop(saved.shop);

      rankRef.current = saved.rank;
      setRank(saved.rank);

      achievementsRef.current = saved.achievements;
      setAchievements(saved.achievements);

      const { next: hydratedGuestBp } = checkAndRolloverBattlePassSeason(saved.battlePass);
      battlePassRef.current = hydratedGuestBp;
      setBattlePass(hydratedGuestBp);

      bikeCustomStateRef.current = saved.bikeCustomState;
      setBikeCustomState(saved.bikeCustomState);

      highScoreRef.current = saved.highScore;
      setHighScore(saved.highScore);
      bestEndlessDistanceRef.current = saved.bestEndlessDistance;
      setBestEndlessDistance(saved.bestEndlessDistance);
      totalMissionsCompletedRef.current = saved.totalMissionsCompleted;
      setTotalMissionsCompleted(saved.totalMissionsCompleted);
      maxCompletedLevelRef.current = saved.maxCompletedLevel;
      setMaxCompletedLevel(saved.maxCompletedLevel);
      setCurrentLevelId(Math.min(5, saved.maxCompletedLevel + 1));
      selectedBikeRef.current = saved.selectedBike;
      setSelectedBike(saved.selectedBike);
      selectedWeatherRef.current = saved.selectedWeather;
      setSelectedWeather(saved.selectedWeather);
      tournamentClaimedWeeksRef.current = saved.tournamentClaimedWeeks;
      setTournamentClaimedWeeks(saved.tournamentClaimedWeeks);
      hasSeenSwipeHintRef.current = saved.hasSeenSwipeHint;
      setCloudSyncStatus('guest');
    },
    []
  );

  /** Handles Real Firebase Auth login (both initial session restore & fresh popup sign-in) */
  const handleFirebaseAuthenticatedUser = useCallback(
    async (
      authUser: {
        uid: string;
        name: string;
        email: string;
        photoUrl: string;
        provider: 'google' | 'facebook';
      },
      announceWelcome: boolean
    ) => {
      console.log(
        `[Google Auth] Authenticating Firebase UID: ${authUser.uid} | Doc Path: users/${authUser.uid} | Email: ${authUser.email}`
      );

      // Switching Guest -> Google: flush Guest progress safely to Mobile Storage first (NEVER overwrite either profile!)
      if (profileRef.current.mode === 'guest' && profileRef.current.hasChosenAccount) {
        const guestId = profileRef.current.uid || getOrCreateGuestId();
        saveGuestSnapshotToStorage(guestId, getFullLocalSnapshot());
      }

      // Deduplicate concurrent auth hydration (prevents onAuthStateChanged vs LoginModal popup race)
      if (inFlightFirebaseAuthRef.current && inFlightFirebaseAuthRef.current.uid === authUser.uid) {
        const activeEntry = inFlightFirebaseAuthRef.current;
        try {
          await activeEntry.promise;
        } catch (err) {
          if (announceWelcome) throw err;
          return;
        }
        if (activeEntry.error) {
          if (announceWelcome) throw activeEntry.error;
          return;
        }
        if (
          announceWelcome &&
          profileRef.current.mode === 'firebase' &&
          profileRef.current.uid === authUser.uid &&
          lastHydratedUidRef.current === authUser.uid
        ) {
          const welcomeName = (profileRef.current.name || authUser.name || 'Rider').split(' ')[0];
          showWelcomeBanner(`Welcome, ${welcomeName} ✅`);
          return;
        }
        if (!announceWelcome) return;
      }

      if (lastHydratedUidRef.current === authUser.uid && !announceWelcome) return;

      const entry: { uid: string; promise: Promise<void>; error: unknown | null } = {
        uid: authUser.uid,
        promise: Promise.resolve(),
        error: null,
      };

      const task = (async () => {
        setCloudSyncStatus('syncing');
        setGoogleStartupError(null);

        try {
          // STEP 1: FIRST call getDoc(users/{UID}) — NEVER overwrite existing doc with defaults!
          const result = await fetchCloudSave(authUser.uid);
          if (result.status === 'offline') {
            firebaseServerConnectedRef.current = false;
            lastHydratedUidRef.current = null;
            setCloudSyncStatus('offline');
            const offlineErr = new Error(
              'Could not load your Google data from Firebase. Please check your internet connection and tap Retry.'
            );
            entry.error = offlineErr;
            setGoogleStartupError(offlineErr.message);
            if (announceWelcome) {
              throw offlineErr;
            }
            return;
          }

          firebaseServerConnectedRef.current = true;
          setLastAccountMode('firebase');

          if (result.status === 'found') {
            // Existing doc found -> LOAD & HYDRATE it (DO NOT overwrite with default 0 Coins!)
            const { needsSchemaUpgrade } = hydrateFromCloudDoc(result.doc, authUser);
            lastHydratedUidRef.current = authUser.uid;
            localWriteVersionRef.current = 0;
            lastSyncedWriteVersionRef.current = 0;

            if (result.migratedFromLegacy) {
              cloudDocExistsRef.current = false;
              const migratedOk = await syncNowToCloud(true, true);
              if (!migratedOk) {
                const migErr = new Error(
                  'Could not migrate your saved data to Firebase Cloud. Please try again.'
                );
                entry.error = migErr;
                if (announceWelcome) throw migErr;
              }
            } else if (needsSchemaUpgrade) {
              void syncNowToCloud(true, false);
            }
            pushRealLeaderboard({
              uid: authUser.uid,
              name: profileRef.current.name || authUser.name || 'Karachi Rider',
              flag: profileRef.current.flag || '🇵🇰',
            });
            if (announceWelcome) {
              const firstName = (profileRef.current.name || authUser.name || 'Rider').split(' ')[0];
              showWelcomeBanner(`Welcome, ${firstName} ✅`);
            }
          } else {
            // Confirmed NOT FOUND -> Brand new Google account: create users/{UID} doc now
            resetInMemoryGameStateToFreshDefaults();
            const cleanGoogleName =
              (authUser.name || authUser.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40) ||
              'Karachi Rider';
            const freshProfile: PlayerProfileState = {
              mode: 'firebase',
              uid: authUser.uid,
              name: cleanGoogleName,
              flag: '🇵🇰',
              photoUrl: authUser.photoUrl || '',
              email: authUser.email || '',
              provider: authUser.provider,
              totalGames: 0,
              totalWins: 0,
              totalDistance: 0,
              playerLevel: 1,
              playerXp: 0,
              hasChosenAccount: true,
            };
            profileRef.current = freshProfile;
            setProfile(freshProfile);
            cloudDocExistsRef.current = false;
            const createdOk = await syncNowToCloud(true, true);
            if (!createdOk) {
              const realDetail = lastCloudSaveErrorRef.current?.message;
              const createErr = new Error(
                realDetail ||
                  'Could not save your new Google account to Firebase Firestore. Check your connection or Firestore rules and try again.'
              );
              entry.error = createErr;
              lastHydratedUidRef.current = null;
              setGoogleStartupError(createErr.message);
              throw createErr;
            }
            lastHydratedUidRef.current = authUser.uid;
            localWriteVersionRef.current = 0;
            lastSyncedWriteVersionRef.current = 0;
            pushRealLeaderboard({
              uid: authUser.uid,
              name: freshProfile.name,
              flag: freshProfile.flag,
            });
            if (announceWelcome) {
              const firstName = freshProfile.name.split(' ')[0];
              showWelcomeBanner(`Welcome, ${firstName} ✅`);
            }
          }
        } catch (err) {
          console.error('Firebase cloud load error:', err);
          entry.error = err;
          lastHydratedUidRef.current = null;
          cloudDocExistsRef.current = false;
          setCloudSyncStatus(
            typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'guest'
          );
          if (!announceWelcome) {
            setGoogleStartupError(
              err instanceof Error
                ? err.message
                : 'Failed to load your Google data from Firebase. Please retry.'
            );
          }
          if (announceWelcome) {
            // NEVER silently fall back to Guest when Google Login fails — propagate real error to LoginModal!
            throw err;
          }
        }
      })();

      entry.promise = task;
      inFlightFirebaseAuthRef.current = entry;
      try {
        await task;
      } finally {
        if (inFlightFirebaseAuthRef.current === entry) {
          inFlightFirebaseAuthRef.current = null;
        }
      }
    },
    [
      getFullLocalSnapshot,
      hydrateFromCloudDoc,
      pushRealLeaderboard,
      resetInMemoryGameStateToFreshDefaults,
      showWelcomeBanner,
      syncNowToCloud,
    ]
  );

  // Real Startup Account Restoration:
  // 1) If Google/Firebase user is signed in -> WAIT for Firestore users/{UID} LOAD before showing Home
  // 2) Else if last login was Guest -> auto-load SAME Guest data from Mobile Storage (NEVER reset!)
  // 3) Else -> show Login Modal
  useEffect(() => {
    if (!auth) {
      if (getLastAccountMode() === 'guest') {
        const savedGuest = loadGuestSaveFromStorage();
        if (savedGuest) {
          hydrateFromGuestSave(savedGuest);
        }
      }
      setAuthInitDone(true);
      return;
    }

    let initialResolved = false;

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        console.log(
          `[Google Auth] Session active on startup/auth change | Firebase UID: ${fbUser.uid} | Email: ${fbUser.email || ''}`
        );
        const isFacebook = fbUser.providerData.some((p) => p.providerId === 'facebook.com');
        const realName =
          (fbUser.displayName || fbUser.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40) ||
          'Karachi Rider';
        void handleFirebaseAuthenticatedUser(
          {
            uid: fbUser.uid,
            name: realName,
            email: fbUser.email || '',
            photoUrl: fbUser.photoURL || '',
            provider: isFacebook ? 'facebook' : 'google',
          },
          false
        ).finally(() => {
          initialResolved = true;
          setAuthInitDone(true);
        });
      } else {
        lastHydratedUidRef.current = null;
        cloudDocExistsRef.current = false;
        setGoogleStartupError(null);

        if (!initialResolved) {
          initialResolved = true;
          // Auto-restore Guest from Mobile Storage ONLY if last active account was Guest
          if (getLastAccountMode() === 'guest') {
            const savedGuest = loadGuestSaveFromStorage();
            if (savedGuest) {
              hydrateFromGuestSave(savedGuest);
              pushRealLeaderboard({
                uid: savedGuest.guestId,
                name: savedGuest.name,
                flag: savedGuest.flag,
                isGuest: true,
                coins: savedGuest.rewards.walletCoins,
                level: savedGuest.playerLevel,
                totalScore: savedGuest.rank.totalScore,
                endlessDistance: savedGuest.bestEndlessDistance,
                missionsCompleted: savedGuest.totalMissionsCompleted,
              });
            } else {
              const guestId = getOrCreateGuestId();
              resetInMemoryGameStateToFreshDefaults();
              const freshGuest: PlayerProfileState = {
                ...loadLocalProfile(),
                mode: 'guest',
                uid: guestId,
                name: 'Guest Rider',
                hasChosenAccount: true,
              };
              profileRef.current = freshGuest;
              setProfile(freshGuest);
              saveGuestSnapshotToStorage(guestId, getFullLocalSnapshot());
              setCloudSyncStatus('guest');
              pushRealLeaderboard({
                uid: guestId,
                name: freshGuest.name,
                flag: freshGuest.flag,
                isGuest: true,
                coins: 0,
                level: 1,
                totalScore: 0,
              });
            }
          } else {
            // User logged out or first visit -> prompt Login Modal cleanly
            const emptySession: PlayerProfileState = {
              ...loadLocalProfile(),
              hasChosenAccount: false,
            };
            profileRef.current = emptySession;
            setProfile(emptySession);
            setCloudSyncStatus(
              typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'guest'
            );
          }
          setAuthInitDone(true);
        } else if (profileRef.current.mode === 'firebase') {
          const clearedSession: PlayerProfileState = {
            ...loadLocalProfile(),
            hasChosenAccount: false,
          };
          profileRef.current = clearedSession;
          setProfile(clearedSession);
          resetInMemoryGameStateToFreshDefaults();
          setCloudSyncStatus(
            typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'guest'
          );
        }
      }
    });
    return () => unsubscribe();
  }, [
    getFullLocalSnapshot,
    handleFirebaseAuthenticatedUser,
    hydrateFromGuestSave,
    pushRealLeaderboard,
    resetInMemoryGameStateToFreshDefaults,
  ]);

  // Live Real-Time Cross-Device Sync Listener on `/users/{uid}` (2 Mobiles = SAME Coins/Diamonds live!)
  useEffect(() => {
    if (profile.mode !== 'firebase' || !profile.uid) return;
    const uid = profile.uid;
    const unsub = subscribeCloudSave(uid, {
      onServerDoc: (remoteDoc, meta) => {
        firebaseServerConnectedRef.current = true;
        // Skip our own local echoes & protect newly earned coins/XP while local writes are in flight or settling
        if (
          lastHydratedUidRef.current !== uid ||
          cloudSyncInFlightRef.current ||
          pendingResyncRef.current ||
          meta.hasPendingWrites ||
          saveDebounceTimerRef.current !== null ||
          localWriteVersionRef.current > lastSyncedWriteVersionRef.current ||
          Date.now() - lastWriteCompletedAtRef.current < 2000
        ) {
          setCloudSyncStatus('synced');
          return;
        }
        hydrateFromCloudDoc(remoteDoc, {
          uid,
          name: remoteDoc.name || profileRef.current.name,
          email: profileRef.current.email || remoteDoc.email,
          photoUrl: remoteDoc.photoUrl || profileRef.current.photoUrl,
          provider: profileRef.current.provider === 'facebook' ? 'facebook' : 'google',
        });
      },
      onConnectionState: (connected) => {
        firebaseServerConnectedRef.current = connected;
        if (!connected) {
          setCloudSyncStatus('offline');
        } else if (profileRef.current.mode === 'firebase') {
          setCloudSyncStatus('synced');
        }
      },
    });
    return () => unsub();
  }, [profile.mode, profile.uid, hydrateFromCloudDoc]);

  // Real-Time Online / Offline Network Monitoring + Flush Pending Saves on Page Close/Background
  useEffect(() => {
    const verifyConnection = async () => {
      const ok = await checkFirebaseServerConnection();
      firebaseServerConnectedRef.current = ok;
      if (profileRef.current.mode === 'guest') {
        setCloudSyncStatus('guest');
        return;
      }
      if (!ok) {
        setCloudSyncStatus('offline');
      } else if (profileRef.current.mode === 'firebase' && profileRef.current.uid) {
        if (lastHydratedUidRef.current !== profileRef.current.uid) {
          void handleFirebaseAuthenticatedUser(
            {
              uid: profileRef.current.uid,
              name: profileRef.current.name,
              email: profileRef.current.email,
              photoUrl: profileRef.current.photoUrl,
              provider: profileRef.current.provider === 'facebook' ? 'facebook' : 'google',
            },
            false
          );
        } else {
          setCloudSyncStatus('synced');
        }
      }
    };

    void verifyConnection();

    const handleOnline = () => {
      void verifyConnection();
    };
    const handleOffline = () => {
      firebaseServerConnectedRef.current = false;
      if (saveDebounceTimerRef.current !== null) {
        window.clearTimeout(saveDebounceTimerRef.current);
        saveDebounceTimerRef.current = null;
      }
      if (profileRef.current.mode === 'firebase') {
        setCloudSyncStatus('offline');
      }
    };
    const flushBeforeBackground = () => {
      const cur = profileRef.current;
      if (cur.mode === 'guest' && cur.hasChosenAccount) {
        const guestId = cur.uid || getOrCreateGuestId();
        saveGuestSnapshotToStorage(guestId, getFullLocalSnapshot());
      } else if (cur.mode === 'firebase' && cur.uid && saveDebounceTimerRef.current !== null) {
        window.clearTimeout(saveDebounceTimerRef.current);
        saveDebounceTimerRef.current = null;
        void syncNowToCloudRef.current(true);
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushBeforeBackground();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('pagehide', flushBeforeBackground);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pagehide', flushBeforeBackground);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (saveDebounceTimerRef.current !== null) {
        window.clearTimeout(saveDebounceTimerRef.current);
        saveDebounceTimerRef.current = null;
      }
    };
  }, [getFullLocalSnapshot, handleFirebaseAuthenticatedUser]);

  const addBattlePassXp = useCallback(
    (deltaXp: number) => {
      if (deltaXp <= 0) return;
      const cur = battlePassRef.current;
      commitBattlePass({
        ...cur,
        xp: cur.xp + Math.floor(deltaXp),
      });
    },
    [commitBattlePass]
  );

  // Grants achievement gifts STRICTLY ONCE per achievement ID (never twice!)
  const grantAchievementRewardsOnce = useCallback(
    (specs: AchievementSpec[], baseAchievements?: AchievementsState): AchievementSpec[] => {
      const curA = baseAchievements ?? achievementsRef.current;
      const toGrant = specs.filter((spec) => !curA.claimedIds.includes(spec.id));
      if (toGrant.length === 0) return [];

      const curR = rewardsRef.current;
      let addedCoins = 0;
      let addedDiamonds = 0;
      const nextOwnedBikes = [...curR.ownedBikes];
      const curRank = rankRef.current;
      const nextUnlockedFrames = [...curRank.unlockedFrames];
      let framesChanged = false;
      const nextClaimedIds = [...curA.claimedIds];
      const nextUnlockedTitles = [...curA.unlockedTitles];

      for (const spec of toGrant) {
        if (nextClaimedIds.includes(spec.id)) continue;
        nextClaimedIds.push(spec.id);
        if (!nextUnlockedTitles.includes(spec.titleName)) {
          nextUnlockedTitles.push(spec.titleName);
        }
        if (spec.rewardCoins > 0) {
          addedCoins += spec.rewardCoins;
        }
        if (spec.rewardDiamonds > 0) {
          addedDiamonds += spec.rewardDiamonds;
        }
        if (spec.rewardGoldenBike && !nextOwnedBikes.includes('golden-aura')) {
          nextOwnedBikes.push('golden-aura');
        }
        if (spec.rewardFrameId && !nextUnlockedFrames.includes(spec.rewardFrameId)) {
          nextUnlockedFrames.push(spec.rewardFrameId);
          framesChanged = true;
        }
      }

      if (addedCoins > 0 || addedDiamonds > 0 || nextOwnedBikes.length !== curR.ownedBikes.length) {
        commitRewards({
          ...curR,
          walletCoins: curR.walletCoins + addedCoins,
          diamonds: (curR.diamonds ?? 0) + addedDiamonds,
          ownedBikes: nextOwnedBikes,
        });
      }

      if (framesChanged) {
        commitRank({
          ...curRank,
          unlockedFrames: nextUnlockedFrames,
        });
      }

      commitAchievements({
        ...curA,
        claimedIds: nextClaimedIds,
        unlockedTitles: nextUnlockedTitles,
      });

      return toGrant;
    },
    [commitAchievements, commitRewards, commitRank]
  );

  const recordAchievementProgress = useCallback(
    (update: AchievementStatUpdate) => {
      const { next, newlyUnlocked } = applyAchievementUpdate(achievementsRef.current, update);
      if (newlyUnlocked.length > 0) {
        // Automatically grant each newly unlocked achievement's Gift ONCE & persist to Firebase
        const grantedNow = grantAchievementRewardsOnce(newlyUnlocked, next);
        setAchievementToastQueue((prev) => [...prev, ...newlyUnlocked]);
        if (grantedNow.length > 0) {
          setPendingAchievementPopups((prev) => {
            const seen = new Set(prev.map((a) => a.id));
            const fresh = grantedNow.filter((a) => !seen.has(a.id));
            return fresh.length > 0 ? [...prev, ...fresh] : prev;
          });
        }
      } else if (next !== achievementsRef.current) {
        commitAchievements(next);
      }
    },
    [commitAchievements, grantAchievementRewardsOnce]
  );

  // Apply / Remove 1 active Achievement or Special Tournament Title across Profile, Main Menu, and Leaderboard (Firebase synced)
  const handleApplyTitle = useCallback(
    (titleId: EquippedTitleId | null) => {
      const curA = achievementsRef.current;
      if (titleId !== null) {
        if (isSpecialTitleId(titleId)) {
          if (!curA.unlockedTitles.includes(WEEKLY_KING_TITLE_NAME)) {
            return;
          }
        } else if (!curA.unlockedIds.includes(titleId)) {
          return;
        }
      }
      commitAchievements({
        ...curA,
        equippedTitleId: titleId,
      });
      pushRealLeaderboard({ equippedTitleId: titleId ?? '' });
      const curProf = profileRef.current;
      if (curProf.mode === 'firebase' && curProf.uid) {
        void syncProfileToCurrentWeeklyTournament({
          uid: curProf.uid,
          name: curProf.name,
          flag: curProf.flag,
          photoUrl: curProf.photoUrl,
          equippedFrame: rankRef.current.equippedFrame,
          equippedTitleId: titleId ?? '',
        });
        void syncNowToCloud(true);
      }
    },
    [commitAchievements, pushRealLeaderboard, syncNowToCloud]
  );

  // Automatic Last Week Winner lookup + Sunday Midnight (Monday 00:00) Weekly Tournament Reward Settlement
  useEffect(() => {
    let cancelled = false;
    const { previousWeekId } = getCurrentTournamentWeekInfo();

    const runLastWeekLookupAndSettlement = async () => {
      const standings = await fetchWeeklyTournamentStandings(previousWeekId);
      if (cancelled) return;

      // Display Last Week Winner (Rank #1 of previous week) on Home Screen & Tournament Modal
      setLastWeekWinnerName(standings.length > 0 ? standings[0].name : null);

      const curProf = profileRef.current;
      if (curProf.mode !== 'firebase' || !curProf.uid) return;
      if (!cloudDocExistsRef.current) return;
      if (tournamentClaimedWeeksRef.current.includes(previousWeekId)) return;
      if (tournamentSettlementInFlightRef.current === previousWeekId) return;

      const myIdx = standings.findIndex((e) => e.uid === curProf.uid);
      if (myIdx === -1) return;

      const myRank = myIdx + 1;
      const myEntry = standings[myIdx];
      if (!myEntry || myEntry.score <= 0) return;

      tournamentSettlementInFlightRef.current = previousWeekId;

      try {
        const outcome = evaluateTournamentOutcome(previousWeekId, myRank, myEntry.score);

        // Mark week settled immediately so rewards are strictly granted ONCE
        const nextClaimedWeeks = Array.from(
          new Set([...tournamentClaimedWeeksRef.current, previousWeekId])
        ).slice(-30);
        tournamentClaimedWeeksRef.current = nextClaimedWeeks;
        setTournamentClaimedWeeks(nextClaimedWeeks);

        if (outcome.targetCompleted && outcome.tier) {
          // Automatically grant Diamonds & Coins
          if (outcome.diamondsAwarded > 0 || outcome.coinsAwarded > 0) {
            const curR = rewardsRef.current;
            commitRewards({
              ...curR,
              walletCoins: curR.walletCoins + outcome.coinsAwarded,
              diamonds: (curR.diamonds ?? 0) + outcome.diamondsAwarded,
            });
          }

          // For 1st Place: unlock Special "Weekly King" Frame & "Weekly King" Title
          if (outcome.grantedWeeklyKingFrame) {
            const curRank = rankRef.current;
            if (!curRank.unlockedFrames.includes(WEEKLY_KING_FRAME_ID)) {
              commitRank({
                ...curRank,
                unlockedFrames: [...curRank.unlockedFrames, WEEKLY_KING_FRAME_ID],
              });
            }
          }
          if (outcome.grantedWeeklyKingTitle) {
            const curA = achievementsRef.current;
            if (!curA.unlockedTitles.includes(WEEKLY_KING_TITLE_NAME)) {
              commitAchievements({
                ...curA,
                unlockedTitles: [...curA.unlockedTitles, WEEKLY_KING_TITLE_NAME],
              });
            }
          }
        }

        // Persist settlement immediately to Firebase Firestore
        markCloudDirty();
        await syncNowToCloud(true);

        if (!cancelled && myRank <= 50) {
          setTournamentResultOutcome(outcome);
        }
      } finally {
        if (tournamentSettlementInFlightRef.current === previousWeekId) {
          tournamentSettlementInFlightRef.current = null;
        }
      }
    };

    void runLastWeekLookupAndSettlement();
    return () => {
      cancelled = true;
    };
  }, [
    activeTournamentWeekId,
    profile.mode,
    profile.uid,
    cloudSyncStatus,
    commitRewards,
    commitRank,
    commitAchievements,
    markCloudDirty,
    syncNowToCloud,
  ]);

  // Automatically refresh Daily Missions at 12:00 AM midnight local time
  useEffect(() => {
    const checkMidnight = () => {
      const synced = syncMissionsWithToday(missionsRef.current);
      if (synced !== missionsRef.current) {
        commitMissions(synced);
      }
    };
    const id = window.setInterval(checkMidnight, 30000);
    return () => window.clearInterval(id);
  }, [commitMissions]);

  const addTotalMissionCoins = useCallback(
    (delta: number) => {
      if (delta <= 0) return;
      const synced = syncMissionsWithToday(missionsRef.current);
      commitMissions({
        ...synced,
        totalCoinsEarned: synced.totalCoinsEarned + delta,
      });
    },
    [commitMissions]
  );

  const endlessUnlocked = true;
  const activeDailyMissions = getActiveDailyMissions(missions);

  const handleScoreUpdate = useCallback(
    (score: number) => {
      setHighScore((prev) => {
        if (score > prev) {
          highScoreRef.current = score;
          saveHighScore(score);
          markCloudDirty();
          return score;
        }
        return prev;
      });
    },
    [markCloudDirty]
  );

  const handleEndlessDistanceUpdate = useCallback(
    (distanceMeters: number) => {
      const clean = Math.max(0, Math.floor(distanceMeters));
      setBestEndlessDistance((prev) => {
        if (clean > prev) {
          bestEndlessDistanceRef.current = clean;
          saveBestEndlessDistance(clean);
          markCloudDirty();
          pushRealLeaderboard({ endlessDistance: clean });
          return clean;
        }
        return prev;
      });
    },
    [markCloudDirty, pushRealLeaderboard]
  );

  // Atomically attempts to claim one of the Top 3 Conqueror Slots for the current 30-day Season (150,000 Score)
  const attemptClaimConquerorTop3Slot = useCallback(async () => {
    const prof = profileRef.current;
    const curRank = syncRankWithCurrentSeason(rankRef.current);
    if (prof.mode !== 'firebase' || !prof.uid) return;
    if (curRank.conquerorSeasonScore < CONQUEROR_MIN_SCORE) return;
    if (curRank.conquerorSlotNumber > 0) return;
    if (conquerorClaimInFlightRef.current) return;

    conquerorClaimInFlightRef.current = true;
    try {
      const season = getCurrentConquerorSeasonInfo();
      const res = await claimConquerorSeasonSlot({
        uid: prof.uid,
        name: prof.name,
        flag: prof.flag,
        score: curRank.conquerorSeasonScore,
        seasonNumber: season.seasonNumber,
      });

      if (res.claimed && res.slotNumber > 0) {
        const latest = syncRankWithCurrentSeason(rankRef.current);
        const nextUnlockedFrames = latest.unlockedFrames.includes('conqueror')
          ? latest.unlockedFrames
          : [...latest.unlockedFrames, 'conqueror' as const];
        const nextSeasonTitles = latest.conquerorSeasonTitles.includes(res.seasonLabel)
          ? latest.conquerorSeasonTitles
          : [...latest.conquerorSeasonTitles, res.seasonLabel];
        const updatedRank: RankState = {
          ...latest,
          conquerorSeasonNumber: season.seasonNumber,
          conquerorSlotNumber: res.slotNumber,
          conquerorReachedAt: latest.conquerorReachedAt || Date.now(),
          unlockedFrames: nextUnlockedFrames,
          conquerorSeasonTitles: nextSeasonTitles,
          equippedConquerorSeasonLabel: res.seasonLabel,
        };
        commitRank(updatedRank);
        pushRealLeaderboard({
          totalScore: updatedRank.totalScore,
          conquerorSeasonNumber: updatedRank.conquerorSeasonNumber,
          conquerorSeasonScore: updatedRank.conquerorSeasonScore,
          conquerorSlotNumber: updatedRank.conquerorSlotNumber,
          conquerorSeasonLabel: res.seasonLabel,
          conquerorReachedAt: updatedRank.conquerorReachedAt,
        });
      }
    } finally {
      conquerorClaimInFlightRef.current = false;
    }
  }, [commitRank, pushRealLeaderboard]);

  // Automatically grant Rank Gift + Profile Frame ONCE whenever Total Score reaches any unclaimed Rank
  // NOTE: Conqueror Golden Frame & Title are NOT auto-granted here — they are ONLY awarded via Top 3 atomic slot claim!
  const grantReachedRankRewardsAutomatically = useCallback(
    (baseRank: RankState, showCelebrationPopup: boolean): RankState => {
      const newlyReached = getUnclaimedReachedTiers(baseRank.totalScore, baseRank.claimedRankIds);
      if (newlyReached.length === 0) {
        return baseRank;
      }

      const curR = rewardsRef.current;
      let addedCoins = 0;
      let addedDiamonds = 0;
      const nextOwnedBikes = [...curR.ownedBikes];
      const nextClaimed = [...baseRank.claimedRankIds];
      const nextUnlockedFrames = [...baseRank.unlockedFrames];
      let nextUnlockedNumberPlate = baseRank.unlockedNumberPlate;
      const nextPending = [...baseRank.pendingRankUps];
      let reachedConquerorNow = false;

      for (const tier of newlyReached) {
        if (nextClaimed.includes(tier.id)) continue;
        nextClaimed.push(tier.id);

        if (tier.rewardCoins > 0) {
          addedCoins += tier.rewardCoins;
        }
        if (tier.rewardDiamonds > 0) {
          addedDiamonds += tier.rewardDiamonds;
        }
        if (tier.rewardBikeId && !nextOwnedBikes.includes(tier.rewardBikeId)) {
          nextOwnedBikes.push(tier.rewardBikeId);
        }
        if (tier.rewardNumberPlate) {
          nextUnlockedNumberPlate = true;
        }
        // Conqueror Golden Frame is strictly limited to Top 3 per Season (never granted blindly!)
        if (tier.id === 'conqueror') {
          reachedConquerorNow = true;
        } else if (tier.rewardFrameId && !nextUnlockedFrames.includes(tier.rewardFrameId)) {
          nextUnlockedFrames.push(tier.rewardFrameId);
        }
        if (showCelebrationPopup && !nextPending.includes(tier.id)) {
          nextPending.push(tier.id);
        }
      }

      if (addedCoins > 0 || addedDiamonds > 0 || nextOwnedBikes.length !== curR.ownedBikes.length) {
        commitRewards({
          ...curR,
          walletCoins: curR.walletCoins + addedCoins,
          diamonds: (curR.diamonds ?? 0) + addedDiamonds,
          ownedBikes: nextOwnedBikes,
        });
        if (addedCoins > 0) {
          addTotalMissionCoins(addedCoins);
        }
        if (addedCoins > 0 || addedDiamonds > 0) {
          recordAchievementProgress({
            addCoins: addedCoins,
            addDiamonds: addedDiamonds,
          });
        }
      }

      const finalizedRank: RankState = {
        ...baseRank,
        claimedRankIds: nextClaimed,
        pendingRankUps: nextPending,
        unlockedFrames: nextUnlockedFrames,
        unlockedNumberPlate: nextUnlockedNumberPlate,
      };
      commitRank(finalizedRank);

      if (reachedConquerorNow) {
        void attemptClaimConquerorTop3Slot();
      }
      return finalizedRank;
    },
    [
      commitRank,
      commitRewards,
      addTotalMissionCoins,
      recordAchievementProgress,
      attemptClaimConquerorTop3Slot,
    ]
  );

  // Auto-grant any unclaimed Rank gifts + frames on startup or after cloud score sync (strictly once)
  useEffect(() => {
    const unclaimed = getUnclaimedReachedTiers(rank.totalScore, rank.claimedRankIds);
    if (unclaimed.length > 0) {
      grantReachedRankRewardsAutomatically(rankRef.current, false);
    }
  }, [rank.totalScore, rank.claimedRankIds, grantReachedRankRewardsAutomatically]);

  // If player has reached 150,000 Score in the current 30-day Season and a Top 3 slot is still open, claim it atomically
  useEffect(() => {
    if (
      profile.mode === 'firebase' &&
      profile.uid &&
      rank.conquerorSeasonScore >= CONQUEROR_MIN_SCORE &&
      rank.conquerorSlotNumber === 0 &&
      conquerorSlots.length < 3
    ) {
      void attemptClaimConquerorTop3Slot();
    }
  }, [
    profile.mode,
    profile.uid,
    rank.conquerorSeasonScore,
    rank.conquerorSlotNumber,
    conquerorSlots.length,
    attemptClaimConquerorTop3Slot,
  ]);

  // Persistent Career Total Score + Player Level XP (Win +100 XP / Lose +30 XP) + Automatic Rank Gift/Frame Grant + Battle Pass XP + Cloud Auto-Save
  const handleRunScoreFinished = useCallback(
    (runScore: number, isWin = false) => {
      const curProf = profileRef.current;
      const xpOutcome = awardRaceXp(curProf.playerLevel, curProf.playerXp, isWin);
      const nextProf: PlayerProfileState = {
        ...curProf,
        totalGames: curProf.totalGames + 1,
        totalWins: (curProf.totalWins || 0) + (isWin ? 1 : 0),
        totalDistance: Math.max(curProf.totalDistance, achievementsRef.current.stats.totalMeters),
        playerLevel: xpOutcome.newLevel,
        playerXp: xpOutcome.newXp,
      };
      commitProfile(nextProf);

      if (xpOutcome.levelsGained > 0) {
        const curRewards = rewardsRef.current;
        commitRewards({
          ...curRewards,
          walletCoins: curRewards.walletCoins + xpOutcome.coinsRewarded,
        });
        setLevelUpNotification({
          newLevel: xpOutcome.newLevel,
          coinsRewarded: xpOutcome.coinsRewarded,
        });
      }

      let latestRankScore = rankRef.current.totalScore;
      if (runScore > 0) {
        const incrementedRank = applyRunScoreToRank(rankRef.current, runScore);
        const finalizedRank = grantReachedRankRewardsAutomatically(incrementedRank, true);
        if (finalizedRank === incrementedRank) {
          commitRank(incrementedRank);
        }
        latestRankScore = finalizedRank.totalScore;
        const earnedBpXp = Math.floor(runScore / 10);
        if (earnedBpXp > 0) {
          addBattlePassXp(earnedBpXp);
        }
      }

      recordAchievementProgress({
        addWins: isWin ? 1 : 0,
        resetWinStreak: !isWin,
        rankScore: latestRankScore,
      });

      // Immediately sync finished game & Level Bar progress to Global Leaderboard (BOTH Google & Guest, Mission vs Endless separate)
      const finishedMode = gameModeRef.current;
      const cleanRunScore = Math.max(0, Math.floor(runScore));
      pushRealLeaderboard({
        deltaMissionScore: finishedMode === 'level' ? cleanRunScore : 0,
        deltaEndlessScore: finishedMode === 'endless' ? cleanRunScore : 0,
        coins: rewardsRef.current.walletCoins,
        level: xpOutcome.newLevel,
        totalScore: latestRankScore,
      });

      // Immediately sync finished game & Level Bar progress to Firestore Cloud & Weekly Tournament (Google)
      if (profileRef.current.mode === 'firebase' && profileRef.current.uid) {
        void syncNowToCloud(true);
        if (runScore > 0) {
          void addScoreToWeeklyTournament({
            uid: profileRef.current.uid,
            name: profileRef.current.name,
            flag: profileRef.current.flag,
            photoUrl: profileRef.current.photoUrl,
            equippedFrame: rankRef.current.equippedFrame,
            equippedTitleId: achievementsRef.current.equippedTitleId ?? '',
            deltaScore: runScore,
          });
        }
      }
    },
    [
      commitProfile,
      commitRewards,
      commitRank,
      grantReachedRankRewardsAutomatically,
      recordAchievementProgress,
      addBattlePassXp,
      syncNowToCloud,
      pushRealLeaderboard,
    ]
  );

  // Dismiss Rank-Up Celebration Modal (Gift & Frame were already granted automatically once!)
  const handleClaimRankReward = useCallback(
    (tier: RankTierSpec) => {
      const curRank = rankRef.current;
      commitRank({
        ...curRank,
        pendingRankUps: curRank.pendingRankUps.filter((id) => id !== tier.id),
      });
    },
    [commitRank]
  );

  // Equip / Change / Remove unlocked Profile Frame from Player Profile
  const handleEquipProfileFrame = useCallback(
    (frameId: ProfileFrameId) => {
      const curRank = rankRef.current;
      if (frameId !== 'none' && !curRank.unlockedFrames.includes(frameId)) {
        return;
      }
      commitRank({
        ...curRank,
        equippedFrame: frameId,
      });
      pushRealLeaderboard({ equippedFrame: frameId });
      const curProf = profileRef.current;
      if (curProf.mode === 'firebase' && curProf.uid) {
        void syncProfileToCurrentWeeklyTournament({
          uid: curProf.uid,
          name: curProf.name,
          flag: curProf.flag,
          photoUrl: curProf.photoUrl,
          equippedFrame: frameId,
          equippedTitleId: achievementsRef.current.equippedTitleId ?? '',
        });
      }
    },
    [commitRank, pushRealLeaderboard]
  );

  const handleTriggerRankConfetti = useCallback(() => {
    setRankConfettiKey((k) => k + 1);
  }, []);

  const handleSelectBike = useCallback(
    (bikeId: BikeId) => {
      const norm = normalizeBikeId(bikeId);
      const cur = rewardsRef.current;
      const isOwned =
        norm === 'fzn-turbo' ||
        cur.ownedBikes.some((id) => normalizeBikeId(id) === norm);
      const hasTrial = norm === 'valkyrie' && cur.superBikeTrialRuns > 0;
      if (!isOwned && !hasTrial) {
        return;
      }
      selectedBikeRef.current = norm;
      setSelectedBike(norm);
      saveSelectedBike(norm);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const handleSelectWeather = useCallback(
    (weather: WeatherType) => {
      selectedWeatherRef.current = weather;
      setSelectedWeather(weather);
      saveSelectedWeather(weather);
      markCloudDirty();
    },
    [markCloudDirty]
  );

  const handleLevelComplete = useCallback(
    (completedLevelId: number, score: number) => {
      handleScoreUpdate(score);
      setMaxCompletedLevel((prev) => {
        const nextMax = Math.max(prev, completedLevelId);
        if (nextMax > prev) {
          maxCompletedLevelRef.current = nextMax;
          saveCompletedLevel(nextMax);
          markCloudDirty();
        }
        return nextMax;
      });
    },
    [handleScoreUpdate, markCloudDirty]
  );

  // Daily Reward claim handler (Days 1-7; Day 7 unlocks Golden Bike VIP for free!)
  const handleClaimDaily = useCallback(
    (spec: DailyRewardSpec, todayKey: string) => {
      const cur = rewardsRef.current;
      const nextOwned = [...cur.ownedBikes];
      if (spec.day === 7 && !nextOwned.includes('valkyrie')) {
        nextOwned.push('valkyrie');
      }
      const next: RewardsState = {
        ...cur,
        walletCoins: cur.walletCoins + spec.coins,
        diamonds: (cur.diamonds ?? 0) + DAILY_REWARD_DIAMONDS,
        ownedBikes: nextOwned,
        superBikeTrialRuns: cur.superBikeTrialRuns + (spec.superBikeTrial ?? 0),
        bonusInventory: {
          ...cur.bonusInventory,
          shield: cur.bonusInventory.shield + (spec.bonusShield ?? 0),
          nitro: cur.bonusInventory.nitro + (spec.bonusNitro ?? 0),
        },
        dailyStreakDay: spec.day,
        lastDailyClaimDate: todayKey,
      };
      commitRewards(next);
      addTotalMissionCoins(spec.coins);
      recordAchievementProgress({
        addCoins: spec.coins,
        addDiamonds: DAILY_REWARD_DIAMONDS,
        streakDays: spec.day,
      });
      // Daily Login / Reward Bonus: +100 Battle Pass XP
      addBattlePassXp(100);
    },
    [commitRewards, addTotalMissionCoins, recordAchievementProgress, addBattlePassXp]
  );

  // Spin Wheel start handler (Free 24h spin OR 20 Rare Diamonds OR 500 Coins paid spin)
  const handleSpinStarted = useCallback(
    (mode: 'free' | 'coins' | 'diamonds'): boolean => {
      const cur = rewardsRef.current;
      const now = Date.now();
      if (mode === 'free') {
        const { isFreeReady } = getFreeSpinStatus(cur, now);
        if (!isFreeReady) return false;
        commitRewards({
          ...cur,
          lastFreeSpinAt: now,
        });
        return true;
      }

      if (mode === 'diamonds') {
        if ((cur.diamonds ?? 0) < SPIN_DIAMOND_COST) return false;
        commitRewards({
          ...cur,
          diamonds: (cur.diamonds ?? 0) - SPIN_DIAMOND_COST,
        });
        return true;
      }

      if (cur.walletCoins < PAID_SPIN_COST) return false;
      commitRewards({
        ...cur,
        walletCoins: cur.walletCoins - PAID_SPIN_COST,
      });
      return true;
    },
    [commitRewards]
  );

  // Spin Wheel win handler (New 8-Slice Economy: Coins, Nitro, Magnet, Petrol, 5/10 Diamonds, 500 Diamonds Jackpot)
  const handleSpinWon = useCallback(
    (segment: SpinSegment): string => {
      const cur = rewardsRef.current;
      let nextCoins = cur.walletCoins;
      let nextDiamonds = cur.diamonds ?? 0;
      let earnedCoins = 0;
      let earnedDiamonds = 0;
      const nextBonus = { ...cur.bonusInventory };
      const winMsg = segment.winText;

      switch (segment.id) {
        case 'coins_100':
        case 'coins_5000':
          earnedCoins = segment.coins ?? 0;
          nextCoins += earnedCoins;
          break;
        case 'diamonds_5':
        case 'diamonds_10':
        case 'jackpot_500_diamonds':
          earnedDiamonds = segment.diamonds ?? 0;
          nextDiamonds += earnedDiamonds;
          break;
        case 'nitro':
          nextBonus.nitro += 1;
          break;
        case 'magnet':
          nextBonus.magnet += 1;
          break;
        case 'petrol':
          nextBonus.petrolFull += 1;
          break;
      }

      commitRewards({
        ...cur,
        walletCoins: nextCoins,
        diamonds: nextDiamonds,
        bonusInventory: nextBonus,
      });
      if (earnedCoins > 0) {
        addTotalMissionCoins(earnedCoins);
      }
      recordAchievementProgress({
        addSpinWins: 1,
        addCoins: earnedCoins,
        addDiamonds: earnedDiamonds,
      });

      return winMsg;
    },
    [commitRewards, addTotalMissionCoins, recordAchievementProgress, maxCompletedLevel]
  );

  // Step 8: Claim Daily Mission reward (adds coins + Shield/Nitro directly to wallet & stash)
  const handleClaimDailyMission = useCallback(
    (mission: DailyMissionWithProgress) => {
      const curM = syncMissionsWithToday(missionsRef.current);
      if (curM.dailyClaimed[mission.id]) return;

      const curR = rewardsRef.current;
      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins + mission.rewardCoins,
        diamonds: (curR.diamonds ?? 0) + MISSION_REWARD_DIAMONDS,
        bonusInventory: {
          ...curR.bonusInventory,
          shield: curR.bonusInventory.shield + (mission.rewardShield ?? 0),
          nitro: curR.bonusInventory.nitro + (mission.rewardNitro ?? 0),
        },
      });

      commitMissions({
        ...curM,
        totalCoinsEarned: curM.totalCoinsEarned + mission.rewardCoins,
        dailyClaimed: {
          ...curM.dailyClaimed,
          [mission.id]: true,
        },
      });
      // Mission Completed Bonus: +50 Battle Pass XP & Real Mission Leaderboard count
      addBattlePassXp(50);
      incrementMissionsCompleted();
      recordAchievementProgress({
        addDailyMissions: 1,
        addCoins: mission.rewardCoins,
        addDiamonds: MISSION_REWARD_DIAMONDS,
      });
    },
    [
      commitRewards,
      commitMissions,
      addBattlePassXp,
      incrementMissionsCompleted,
      recordAchievementProgress,
    ]
  );

  // Step 8: Claim Weekly Bara Inam reward (2000 Coins + Golden Bike Unlock OR Super Bike Skin)
  const handleClaimWeeklyMission = useCallback(
    (mission: WeeklyMissionWithProgress) => {
      const curM = syncMissionsWithToday(missionsRef.current);
      if (curM.weeklyClaimed[mission.id]) return;

      const curR = rewardsRef.current;
      const nextOwned = [...curR.ownedBikes];
      if ((mission.unlockGoldenBike || mission.unlockSuperBikeSkin) && !nextOwned.includes('aura')) {
        nextOwned.push('aura');
      }
      if (mission.unlockGoldenBike && !nextOwned.includes('valkyrie')) {
        nextOwned.push('valkyrie');
      }

      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins + mission.rewardCoins,
        diamonds: (curR.diamonds ?? 0) + MISSION_REWARD_DIAMONDS,
        ownedBikes: nextOwned,
      });

      commitMissions({
        ...curM,
        totalCoinsEarned: curM.totalCoinsEarned + mission.rewardCoins,
        weeklyClaimed: {
          ...curM.weeklyClaimed,
          [mission.id]: true,
        },
        superBikeSkinUnlocked: curM.superBikeSkinUnlocked || Boolean(mission.unlockSuperBikeSkin),
        superBikeSkinEquipped: curM.superBikeSkinEquipped || Boolean(mission.unlockSuperBikeSkin),
      });

      // Also save unlocked Super Bike Skin into Universal Collection & equip it
      if (mission.unlockSuperBikeSkin) {
        const curS = shopRef.current;
        const rewardSkin: BikeSkinId = 'golden-king';
        const nextOwnedSkins = curS.ownedSkins.includes(rewardSkin)
          ? curS.ownedSkins
          : [...curS.ownedSkins, rewardSkin];
        commitShop({
          ...curS,
          ownedSkins: nextOwnedSkins,
          equippedSkin: rewardSkin,
        });
      }

      // Mission Completed Bonus: +50 Battle Pass XP & Real Mission Leaderboard count
      addBattlePassXp(50);
      incrementMissionsCompleted();
      recordAchievementProgress({
        addCoins: mission.rewardCoins,
        addDiamonds: MISSION_REWARD_DIAMONDS,
      });
    },
    [
      commitRewards,
      commitMissions,
      commitShop,
      addBattlePassXp,
      incrementMissionsCompleted,
      recordAchievementProgress,
    ]
  );

  const handleToggleSuperBikeSkin = useCallback(() => {
    const curM = missionsRef.current;
    if (!curM.superBikeSkinUnlocked) return;
    commitMissions({
      ...curM,
      superBikeSkinEquipped: !curM.superBikeSkinEquipped,
    });
  }, [commitMissions]);

  // Live mission updates from active gameplay (Coins, Near Miss, Crash-Free Distance)
  const handleLiveMissionProgress = useCallback(
    (update: { addCoins?: number; addNearMiss?: number; noCrashMeters?: number }) => {
      const curM = syncMissionsWithToday(missionsRef.current);
      const nextCoins = curM.dailyProgress.coins + (update.addCoins ?? 0);
      const nextNearMiss = curM.dailyProgress.near_miss + (update.addNearMiss ?? 0);
      const nextSafe = Math.max(curM.dailyProgress.no_crash_meters, update.noCrashMeters ?? 0);
      const nextTotalCoins = curM.totalCoinsEarned + (update.addCoins ?? 0);

      if (
        nextCoins === curM.dailyProgress.coins &&
        nextNearMiss === curM.dailyProgress.near_miss &&
        nextSafe === curM.dailyProgress.no_crash_meters &&
        nextTotalCoins === curM.totalCoinsEarned
      ) {
        return;
      }

      commitMissions({
        ...curM,
        dailyProgress: {
          coins: nextCoins,
          near_miss: nextNearMiss,
          no_crash_meters: nextSafe,
        },
        totalCoinsEarned: nextTotalCoins,
      });

      recordAchievementProgress({
        addCoins: update.addCoins,
        addNearMiss: update.addNearMiss,
        noCrashMeters: update.noCrashMeters,
      });
    },
    [commitMissions, recordAchievementProgress]
  );

  // Buy any locked garage bike using Wallet Coins + Career Rider Level check
  const handleBuyBike = useCallback(
    (bike: BikeConfig) => {
      const cur = rewardsRef.current;
      const curPlayerLevel = Math.max(1, Math.min(99, profileRef.current.playerLevel || 1));
      if (cur.ownedBikes.includes(bike.id) || isBikeUnlocked(bike.id, maxCompletedLevel)) {
        handleSelectBike(bike.id);
        return;
      }
      if (curPlayerLevel < bike.requiredPlayerLevel) return;
      if (cur.walletCoins < bike.coinPrice) return;
      commitRewards({
        ...cur,
        walletCoins: cur.walletCoins - bike.coinPrice,
        ownedBikes: [...cur.ownedBikes, bike.id],
      });
      handleSelectBike(bike.id);
    },
    [commitRewards, handleSelectBike, maxCompletedLevel]
  );

  // Add coins collected during races to the persistent Wallet
  const handleCoinsEarned = useCallback(
    (earned: number) => {
      if (earned <= 0) return;
      const cur = rewardsRef.current;
      commitRewards({
        ...cur,
        walletCoins: cur.walletCoins + earned,
      });
    },
    [commitRewards]
  );

  // --- PREMIUM SHOP HANDLERS ---
  const handleMarkShopVisited = useCallback(() => {
    const curS = shopRef.current;
    if (!curS.hasVisitedShop) {
      commitShop({ ...curS, hasVisitedShop: true });
    }
  }, [commitShop]);

  const handleBuyShopBike = useCallback(
    (bikeId: BikeId, price: number): boolean => {
      const cur = rewardsRef.current;
      if (cur.ownedBikes.includes(bikeId) || isBikeUnlocked(bikeId, maxCompletedLevel)) {
        handleSelectBike(bikeId);
        return true;
      }
      if (cur.walletCoins < price) return false;
      commitRewards({
        ...cur,
        walletCoins: cur.walletCoins - price,
        ownedBikes: [...cur.ownedBikes, bikeId],
      });
      handleSelectBike(bikeId);
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, handleSelectBike, recordAchievementProgress, maxCompletedLevel]
  );

  const handleBuyShopSkin = useCallback(
    (skinId: BikeSkinId, price: number): boolean => {
      const curR = rewardsRef.current;
      const curS = shopRef.current;
      if (curS.ownedSkins.includes(skinId)) {
        commitShop({ ...curS, equippedSkin: skinId });
        return true;
      }
      if (curR.walletCoins < price) return false;
      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins - price,
      });
      commitShop({
        ...curS,
        ownedSkins: [...curS.ownedSkins, skinId],
        equippedSkin: skinId,
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitShop, recordAchievementProgress]
  );

  const handleEquipShopSkin = useCallback(
    (skinId: BikeSkinId) => {
      const curS = shopRef.current;
      if (skinId !== 'default' && !curS.ownedSkins.includes(skinId)) return;
      commitShop({ ...curS, equippedSkin: skinId });
    },
    [commitShop]
  );

  const handleBuyShopPowerUp = useCallback(
    (item: PowerUpShopItem, qty: number): boolean => {
      const curR = rewardsRef.current;
      const safeQty = Math.max(1, Math.min(10, Math.floor(qty)));
      const totalCost = item.price * safeQty;
      if (curR.walletCoins < totalCost) return false;
      const grant = item.grantAmount * safeQty;
      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins - totalCost,
        bonusInventory: {
          ...curR.bonusInventory,
          [item.inventoryKey]: (curR.bonusInventory[item.inventoryKey] ?? 0) + grant,
        },
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, recordAchievementProgress]
  );

  const handleBuyStarterPack = useCallback((): boolean => {
    const curR = rewardsRef.current;
    const curS = shopRef.current;
    if (curS.starterPackClaimed || curR.walletCoins < 500) return false;
    commitRewards({
      ...curR,
      walletCoins: curR.walletCoins - 500 + 1000,
      bonusInventory: {
        ...curR.bonusInventory,
        shield: curR.bonusInventory.shield + 3,
        nitro: curR.bonusInventory.nitro + 2,
      },
    });
    commitShop({
      ...curS,
      starterPackClaimed: true,
    });
    addTotalMissionCoins(1000);
    recordAchievementProgress({ addShopPurchases: 1, addCoins: 1000 });
    return true;
  }, [commitRewards, commitShop, addTotalMissionCoins, recordAchievementProgress]);

  const handleBuyLuckyBox = useCallback((): {
    ok: boolean;
    prizeTitle: string;
    prizeSubtitle: string;
    wonCoins?: boolean;
  } => {
    const curR = rewardsRef.current;
    const curS = shopRef.current;
    if (curR.walletCoins < 500) {
      return { ok: false, prizeTitle: '', prizeSubtitle: '' };
    }

    const unownedSkins = BIKE_SKINS.filter((s) => !curS.ownedSkins.includes(s.id));
    const roll = Math.random();

    // ~34% chance: Random Unowned Bike Skin (if any left)
    if (roll < 0.34 && unownedSkins.length > 0) {
      const wonSkin = unownedSkins[Math.floor(Math.random() * unownedSkins.length)];
      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins - 500,
      });
      commitShop({
        ...curS,
        ownedSkins: [...curS.ownedSkins, wonSkin.id],
        equippedSkin: wonSkin.id,
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return {
        ok: true,
        prizeTitle: 'CONGRATULATIONS! New Skin Unlocked!',
        prizeSubtitle: `${wonSkin.name} unlocked and equipped from Lucky Box!`,
      };
    }

    // ~33% chance: JACKPOT 1000 Coins!
    if (roll < 0.67) {
      commitRewards({
        ...curR,
        walletCoins: curR.walletCoins - 500 + 1000,
      });
      addTotalMissionCoins(1000);
      recordAchievementProgress({ addShopPurchases: 1, addCoins: 1000 });
      return {
        ok: true,
        prizeTitle: 'JACKPOT! You Won 1000 Coins!',
        prizeSubtitle: '1000 Coins from Lucky Box added directly to your wallet!',
        wonCoins: true,
      };
    }

    // ~33% chance: Super Power-Up Bundle (2 Shield + 2 Nitro + 1 Magnet)
    commitRewards({
      ...curR,
      walletCoins: curR.walletCoins - 500,
      bonusInventory: {
        ...curR.bonusInventory,
        shield: curR.bonusInventory.shield + 2,
        nitro: curR.bonusInventory.nitro + 2,
        magnet: curR.bonusInventory.magnet + 1,
      },
    });
    recordAchievementProgress({ addShopPurchases: 1 });
    return {
      ok: true,
      prizeTitle: 'CONGRATULATIONS! Power-Up Pack!',
      prizeSubtitle: 'You won +2 Shields, +2 Nitros, and +1 Magnet from Lucky Box!',
    };
  }, [commitRewards, commitShop, addTotalMissionCoins, recordAchievementProgress]);

  // Fallback claim handler for any unlocked-but-unclaimed Achievement (strictly granted ONCE only!)
  const handleClaimAchievement = useCallback(
    (item: AchievementProgressItem) => {
      if (!item.canClaim) return;
      grantAchievementRewardsOnce([item]);
    },
    [grantAchievementRewardsOnce]
  );

  // --- SEASON 1 ROYAL PASS (100 RP) HANDLERS — PREMIUM IS STRICTLY 300 DIAMONDS ONLY (NO COINS!) ---
  const handleBuyPremiumPass = useCallback(
    (with25Levels = false, _payWithDiamonds = true): boolean => {
      const curBp = battlePassRef.current;
      const curR = rewardsRef.current;
      if (curBp.isPremium) return false;

      // Strictly Diamonds-only: 300 Diamonds for Premium
      const dCost = with25Levels ? PREMIUM_PLUS_25_DIAMOND_COST : PREMIUM_PASS_DIAMOND_COST;
      if ((curR.diamonds ?? 0) < dCost) return false;
      commitRewards({
        ...curR,
        diamonds: (curR.diamonds ?? 0) - dCost,
      });

      const nextXp = with25Levels ? Math.max(curBp.xp + 2500, 2400) : curBp.xp;

      commitBattlePass({
        ...curBp,
        xp: nextXp,
        isPremium: true,
        isDiamondPremium: true,
      });

      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitBattlePass, recordAchievementProgress]
  );

  // Endless Mode Reward: +1 Rare Diamond every 1,000 meters!
  const handleEndlessDiamondEarned = useCallback(
    (count: number) => {
      if (count <= 0) return;
      const cur = rewardsRef.current;
      commitRewards({
        ...cur,
        diamonds: (cur.diamonds ?? 0) + count,
      });
      recordAchievementProgress({ addDiamonds: count });
    },
    [commitRewards, recordAchievementProgress]
  );

  // Early Unlock Mythic Suit (RP 100) using 500 Rare Diamonds
  const handleEarlyUnlockMythicSuit = useCallback((): boolean => {
    const curBp = battlePassRef.current;
    const curR = rewardsRef.current;
    if (curBp.mythicSuitEarlyUnlocked) return false;
    if ((curR.diamonds ?? 0) < MYTHIC_SUIT_EARLY_DIAMOND_COST) return false;

    const nextOwnedBikes = curR.ownedBikes.includes('valkyrie')
      ? curR.ownedBikes
      : [...curR.ownedBikes, 'valkyrie' as BikeId];

    commitRewards({
      ...curR,
      diamonds: (curR.diamonds ?? 0) - MYTHIC_SUIT_EARLY_DIAMOND_COST,
      ownedBikes: nextOwnedBikes,
    });

    const nextOwnedHelmets = curBp.ownedHelmets.includes('king-crown-helmet')
      ? curBp.ownedHelmets
      : [...curBp.ownedHelmets, 'king-crown-helmet' as BpHelmetId];
    const nextOwnedJackets = (curBp.ownedJackets ?? ['none']).includes('king-jacket')
      ? curBp.ownedJackets ?? ['none']
      : [...(curBp.ownedJackets ?? ['none']), 'king-jacket' as BpJacketId];
    const nextOwnedCharSkins = (curBp.ownedCharacterSkins ?? ['default']).includes('karachi-king-mythic')
      ? curBp.ownedCharacterSkins ?? ['default']
      : [...(curBp.ownedCharacterSkins ?? ['default']), 'karachi-king-mythic' as CharacterSkinId];

    commitBattlePass({
      ...curBp,
      mythicSuitEarlyUnlocked: true,
      ownedHelmets: nextOwnedHelmets,
      ownedJackets: nextOwnedJackets,
      ownedCharacterSkins: nextOwnedCharSkins,
      cosmetics: {
        ...curBp.cosmetics,
        jacket: 'king-jacket',
        helmet: 'king-crown-helmet',
        characterSkin: 'karachi-king-mythic',
        title: 'KING OF KARACHI',
      },
    });
    handleSelectBike('valkyrie');
    return true;
  }, [commitRewards, commitBattlePass, handleSelectBike]);

  // Shared helper to grant any single or mega-bundle RP reward into Garage / Wallet / Cosmetics
  const applyRpRewardList = useCallback(
    (
      rewardsToApply: { level: number; track: 'free' | 'premium'; reward: BpRewardSpec }[]
    ): { count: number; totalCoins: number; unlockedBikes: string[]; lastTitle: string } => {
      if (rewardsToApply.length === 0) {
        return { count: 0, totalCoins: 0, unlockedBikes: [], lastTitle: '' };
      }

      const curBp = battlePassRef.current;
      const curR = rewardsRef.current;
      const curS = shopRef.current;
      const curA = achievementsRef.current;

      let nextCoins = curR.walletCoins;
      let nextDiamonds = curR.diamonds ?? 0;
      let totalCoinsAdded = 0;
      const nextOwnedBikes = [...curR.ownedBikes];
      const unlockedBikes: string[] = [];
      let lastBikeToEquip: BikeId | null = null;
      const nextBonus = { ...curR.bonusInventory };
      let rewardsDirty = false;

      let nextOwnedSkins = [...curS.ownedSkins];
      let nextEquippedSkin = curS.equippedSkin;
      let shopDirty = false;

      let nextUnlockedTitles = [...curA.unlockedTitles];
      let achDirty = false;

      let nextCosmetics = { ...curBp.cosmetics };
      let nextOwnedHelmets = [...curBp.ownedHelmets];
      let nextOwnedTrails = [...curBp.ownedTrails];
      let nextOwnedJackets: BpJacketId[] = Array.from(
        new Set<BpJacketId>(['none', ...(curBp.ownedJackets ?? [])])
      );
      let nextOwnedCharacterSkins: CharacterSkinId[] = Array.from(
        new Set<CharacterSkinId>(['default', ...(curBp.ownedCharacterSkins ?? [])])
      );
      let nextXp = curBp.xp;
      let nextUnlimitedPetrolUntil = curBp.unlimitedPetrolUntil;

      const nextClaimedFree = [...curBp.claimedFreeLevels];
      const nextClaimedPrem = [...curBp.claimedPremiumLevels];

      let totalDuplicateCoinsAdded = 0;

      for (const entry of rewardsToApply) {
        const { level, track, reward } = entry;
        if (track === 'free') {
          if (!nextClaimedFree.includes(level)) nextClaimedFree.push(level);
        } else {
          if (!nextClaimedPrem.includes(level)) nextClaimedPrem.push(level);
        }

        const addDuplicateReplacementCoins = (amt: number) => {
          if (amt > 0) {
            nextCoins += amt;
            totalCoinsAdded += amt;
            totalDuplicateCoinsAdded += amt;
            rewardsDirty = true;
          }
        };

        if (reward.coins && reward.coins > 0) {
          nextCoins += reward.coins;
          totalCoinsAdded += reward.coins;
          rewardsDirty = true;
        }
        if (reward.diamonds && reward.diamonds > 0) {
          // Only the 6 designated Premium Diamond levels have reward.diamonds (50 each)
          const toGrant = Math.min(MAX_REWARD_DIAMONDS, reward.diamonds);
          if (toGrant > 0) {
            nextDiamonds += toGrant;
            rewardsDirty = true;
          }
        }
        if (reward.powerupKey && reward.powerupAmount) {
          nextBonus[reward.powerupKey] =
            (nextBonus[reward.powerupKey] ?? 0) + reward.powerupAmount;
          rewardsDirty = true;
        }
        if (reward.bikeId) {
          const normRewardBike = normalizeBikeId(reward.bikeId);
          if (!nextOwnedBikes.includes(normRewardBike)) {
            nextOwnedBikes.push(normRewardBike);
            unlockedBikes.push(normRewardBike);
            rewardsDirty = true;
            lastBikeToEquip = normRewardBike;
          } else {
            // Duplicate owned bike -> Replace with Coins (never Diamonds!)
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          }
        }
        if (reward.skinId) {
          if (!nextOwnedSkins.includes(reward.skinId)) {
            nextOwnedSkins = [...nextOwnedSkins, reward.skinId];
            nextEquippedSkin = reward.skinId;
            shopDirty = true;
          } else {
            // Duplicate owned skin -> Replace with Coins!
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          }
        }
        if (reward.helmetId) {
          if (reward.helmetId !== 'none' && nextOwnedHelmets.includes(reward.helmetId)) {
            // Duplicate owned helmet -> Replace with Coins!
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          } else {
            nextCosmetics = { ...nextCosmetics, helmet: reward.helmetId };
            if (reward.helmetId !== 'none') {
              nextOwnedHelmets = [...nextOwnedHelmets, reward.helmetId];
            }
          }
        }
        if (reward.trailId) {
          if (reward.trailId !== 'none' && nextOwnedTrails.includes(reward.trailId)) {
            // Duplicate owned trail -> Replace with Coins!
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          } else {
            nextCosmetics = { ...nextCosmetics, trail: reward.trailId };
            if (reward.trailId !== 'none') {
              nextOwnedTrails = [...nextOwnedTrails, reward.trailId];
            }
          }
        }
        if (reward.jacketId) {
          if (reward.jacketId !== 'none' && nextOwnedJackets.includes(reward.jacketId)) {
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          } else {
            nextCosmetics = { ...nextCosmetics, jacket: reward.jacketId };
            if (!nextOwnedJackets.includes(reward.jacketId)) {
              nextOwnedJackets = [...nextOwnedJackets, reward.jacketId];
            }
          }
          if (reward.jacketId === 'king-jacket') {
            if (!nextOwnedCharacterSkins.includes('karachi-king-mythic')) {
              nextOwnedCharacterSkins = [...nextOwnedCharacterSkins, 'karachi-king-mythic'];
            }
            nextCosmetics = { ...nextCosmetics, characterSkin: 'karachi-king-mythic' };
          }
        }
        if (reward.kind === 'dragon' || reward.dragonSkin) {
          if (nextOwnedCharacterSkins.includes('dragon-rider')) {
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          } else {
            nextOwnedCharacterSkins = [...nextOwnedCharacterSkins, 'dragon-rider'];
            nextCosmetics = {
              ...nextCosmetics,
              dragonSkin: true,
              characterSkin: 'dragon-rider',
            };
          }
        }
        if (reward.plateCode) {
          nextCosmetics = { ...nextCosmetics, plateCode: reward.plateCode };
        }
        if (reward.titleReward) {
          nextCosmetics = { ...nextCosmetics, title: reward.titleReward };
          if (!nextUnlockedTitles.includes(reward.titleReward)) {
            nextUnlockedTitles = [...nextUnlockedTitles, reward.titleReward];
            achDirty = true;
          }
        }
        if (reward.hornId) {
          if (nextCosmetics.horn === reward.hornId) {
            addDuplicateReplacementCoins(getDuplicateReplacementCoins(reward));
          } else {
            nextCosmetics = { ...nextCosmetics, horn: reward.hornId };
          }
        }
        if (reward.bonusXp && reward.bonusXp > 0) {
          nextXp += reward.bonusXp;
        }
        if (reward.unlimitedPetrolHours && reward.unlimitedPetrolHours > 0) {
          const baseTs = Math.max(Date.now(), nextUnlimitedPetrolUntil ?? 0);
          nextUnlimitedPetrolUntil = baseTs + reward.unlimitedPetrolHours * 60 * 60 * 1000;
        }
      }

      if (rewardsDirty) {
        commitRewards({
          ...curR,
          walletCoins: nextCoins,
          diamonds: nextDiamonds,
          ownedBikes: nextOwnedBikes,
          bonusInventory: nextBonus,
        });
      }
      const totalDiamondsAdded = Math.max(0, nextDiamonds - (curR.diamonds ?? 0));
      if (totalCoinsAdded > 0) {
        addTotalMissionCoins(totalCoinsAdded);
      }
      if (totalCoinsAdded > 0 || totalDiamondsAdded > 0) {
        recordAchievementProgress({
          addCoins: totalCoinsAdded,
          addDiamonds: totalDiamondsAdded,
        });
      }
      if (lastBikeToEquip) {
        handleSelectBike(lastBikeToEquip);
      }
      if (shopDirty) {
        commitShop({
          ...curS,
          ownedSkins: nextOwnedSkins,
          equippedSkin: nextEquippedSkin,
        });
      }
      if (achDirty) {
        commitAchievements({
          ...curA,
          unlockedTitles: nextUnlockedTitles,
        });
      }

      commitBattlePass({
        ...curBp,
        xp: nextXp,
        claimedFreeLevels: nextClaimedFree,
        claimedPremiumLevels: nextClaimedPrem,
        cosmetics: nextCosmetics,
        ownedHelmets: nextOwnedHelmets,
        ownedTrails: nextOwnedTrails,
        ownedJackets: nextOwnedJackets,
        ownedCharacterSkins: nextOwnedCharacterSkins,
        unlimitedPetrolUntil: nextUnlimitedPetrolUntil,
      });

      const baseTitle = rewardsToApply[rewardsToApply.length - 1].reward.title;
      const lastTitle =
        totalDuplicateCoinsAdded > 0
          ? `${baseTitle} (Duplicate → +${totalDuplicateCoinsAdded.toLocaleString()} Coins)`
          : baseTitle;
      return {
        count: rewardsToApply.length,
        totalCoins: totalCoinsAdded,
        unlockedBikes,
        lastTitle,
      };
    },
    [
      commitBattlePass,
      commitRewards,
      commitShop,
      commitAchievements,
      handleSelectBike,
      addTotalMissionCoins,
      recordAchievementProgress,
    ]
  );

  const handleClaimBpReward = useCallback(
    (
      levelNum: number,
      track: 'free' | 'premium'
    ): { ok: boolean; rewardTitle: string; isCoins: boolean } => {
      const curBp = battlePassRef.current;
      const bpInfo = getBpLevelInfo(curBp.xp);
      if (levelNum < 1 || levelNum > bpInfo.level) {
        return { ok: false, rewardTitle: '', isCoins: false };
      }
      if (track === 'premium' && !curBp.isPremium) {
        return { ok: false, rewardTitle: '', isCoins: false };
      }
      const alreadyClaimed =
        track === 'free'
          ? curBp.claimedFreeLevels.includes(levelNum)
          : curBp.claimedPremiumLevels.includes(levelNum);
      if (alreadyClaimed) {
        return { ok: false, rewardTitle: '', isCoins: false };
      }

      const spec = SEASON_1_LEVELS.find((l) => l.level === levelNum);
      if (!spec) return { ok: false, rewardTitle: '', isCoins: false };
      const reward = track === 'free' ? spec.free : spec.premium;

      const summary = applyRpRewardList([{ level: levelNum, track, reward }]);
      return {
        ok: summary.count > 0,
        rewardTitle: summary.lastTitle || reward.title,
        isCoins: summary.totalCoins > 0,
      };
    },
    [applyRpRewardList]
  );

  const handleClaimAllBpRewards = useCallback((): {
    count: number;
    totalCoins: number;
    unlockedBikes: string[];
  } => {
    const curBp = battlePassRef.current;
    const bpInfo = getBpLevelInfo(curBp.xp);
    const batch: { level: number; track: 'free' | 'premium'; reward: BpRewardSpec }[] = [];

    for (const spec of SEASON_1_LEVELS) {
      if (spec.level > bpInfo.level) break;
      if (!curBp.claimedFreeLevels.includes(spec.level)) {
        batch.push({ level: spec.level, track: 'free', reward: spec.free });
      }
      if (curBp.isPremium && !curBp.claimedPremiumLevels.includes(spec.level)) {
        batch.push({ level: spec.level, track: 'premium', reward: spec.premium });
      }
    }

    const res = applyRpRewardList(batch);
    return {
      count: res.count,
      totalCoins: res.totalCoins,
      unlockedBikes: res.unlockedBikes,
    };
  }, [applyRpRewardList]);

  const handleClaimRpMission = useCallback(
    (mission: RpMissionWithProgress): boolean => {
      if (!mission.canClaim) return false;
      const curBp = battlePassRef.current;
      const today = getTodayBpKey();
      const week = getWeekBpKey();

      const nextDaily =
        curBp.rpMissionDailyDate === today ? [...(curBp.rpMissionDailyClaimed ?? [])] : [];
      const nextWeekly =
        curBp.rpMissionWeeklyKey === week ? [...(curBp.rpMissionWeeklyClaimed ?? [])] : [];
      const nextSeason = [...(curBp.rpMissionSeasonClaimed ?? [])];

      if (mission.category === 'daily') {
        if (nextDaily.includes(mission.id)) return false;
        nextDaily.push(mission.id);
      } else if (mission.category === 'weekly') {
        if (nextWeekly.includes(mission.id)) return false;
        nextWeekly.push(mission.id);
      } else {
        if (nextSeason.includes(mission.id)) return false;
        nextSeason.push(mission.id);
      }

      commitBattlePass({
        ...curBp,
        xp: curBp.xp + mission.xpReward,
        rpMissionDailyDate: today,
        rpMissionDailyClaimed: nextDaily,
        rpMissionWeeklyKey: week,
        rpMissionWeeklyClaimed: nextWeekly,
        rpMissionSeasonClaimed: nextSeason,
      });

      const curR = rewardsRef.current;
      commitRewards({
        ...curR,
        diamonds: (curR.diamonds ?? 0) + MISSION_REWARD_DIAMONDS,
      });
      incrementMissionsCompleted();
      recordAchievementProgress({
        addDailyMissions: mission.category === 'daily' ? 1 : 0,
        addDiamonds: MISSION_REWARD_DIAMONDS,
      });

      return true;
    },
    [commitBattlePass, commitRewards, incrementMissionsCompleted, recordAchievementProgress]
  );

  // Universal Collection / My Garage: Equip & Buy Helmets, Jackets, Character Skins, Trails (saves immediately to Firebase)
  const handleEquipBpHelmet = useCallback(
    (helmetId: BpHelmetId) => {
      const curBp = battlePassRef.current;
      if (
        helmetId !== 'none' &&
        helmetId !== 'black-gold-helmet' &&
        !curBp.ownedHelmets.includes(helmetId)
      ) {
        return;
      }
      commitBattlePass({
        ...curBp,
        cosmetics: { ...curBp.cosmetics, helmet: helmetId },
      });
    },
    [commitBattlePass]
  );

  const handleBuyCollectionHelmet = useCallback(
    (helmetId: BpHelmetId): boolean => {
      const item = COLLECTION_HELMETS.find((h) => h.id === helmetId);
      if (!item) return false;
      const curBp = battlePassRef.current;
      if (item.isDefault || curBp.ownedHelmets.includes(helmetId)) {
        handleEquipBpHelmet(helmetId);
        return true;
      }
      const curR = rewardsRef.current;
      if (item.coinPrice && item.coinPrice > 0) {
        if (curR.walletCoins < item.coinPrice) return false;
        commitRewards({ ...curR, walletCoins: curR.walletCoins - item.coinPrice });
      } else if (item.diamondPrice && item.diamondPrice > 0) {
        if ((curR.diamonds ?? 0) < item.diamondPrice) return false;
        commitRewards({ ...curR, diamonds: (curR.diamonds ?? 0) - item.diamondPrice });
      } else {
        return false;
      }
      commitBattlePass({
        ...curBp,
        ownedHelmets: [...curBp.ownedHelmets, helmetId],
        cosmetics: { ...curBp.cosmetics, helmet: helmetId },
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitBattlePass, handleEquipBpHelmet, recordAchievementProgress]
  );

  const handleEquipBpJacket = useCallback(
    (jacketId: BpJacketId) => {
      const curBp = battlePassRef.current;
      const owned = curBp.ownedJackets ?? ['none'];
      if (jacketId !== 'none' && !owned.includes(jacketId)) return;
      commitBattlePass({
        ...curBp,
        cosmetics: { ...curBp.cosmetics, jacket: jacketId },
      });
    },
    [commitBattlePass]
  );

  const handleBuyCollectionJacket = useCallback(
    (jacketId: BpJacketId): boolean => {
      const item = COLLECTION_JACKETS.find((j) => j.id === jacketId);
      if (!item) return false;
      const curBp = battlePassRef.current;
      const owned = curBp.ownedJackets ?? ['none'];
      if (item.isDefault || owned.includes(jacketId)) {
        handleEquipBpJacket(jacketId);
        return true;
      }
      const curR = rewardsRef.current;
      if (item.coinPrice && item.coinPrice > 0) {
        if (curR.walletCoins < item.coinPrice) return false;
        commitRewards({ ...curR, walletCoins: curR.walletCoins - item.coinPrice });
      } else if (item.diamondPrice && item.diamondPrice > 0) {
        if ((curR.diamonds ?? 0) < item.diamondPrice) return false;
        commitRewards({ ...curR, diamonds: (curR.diamonds ?? 0) - item.diamondPrice });
      } else {
        return false;
      }
      commitBattlePass({
        ...curBp,
        ownedJackets: [...owned, jacketId],
        cosmetics: { ...curBp.cosmetics, jacket: jacketId },
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitBattlePass, handleEquipBpJacket, recordAchievementProgress]
  );

  const handleEquipCharacterSkin = useCallback(
    (skinId: CharacterSkinId) => {
      const curBp = battlePassRef.current;
      const owned = curBp.ownedCharacterSkins ?? ['default'];
      if (skinId !== 'default' && !owned.includes(skinId)) return;
      commitBattlePass({
        ...curBp,
        cosmetics: {
          ...curBp.cosmetics,
          characterSkin: skinId,
          dragonSkin: skinId === 'dragon-rider',
        },
      });
    },
    [commitBattlePass]
  );

  const handleBuyCollectionCharacterSkin = useCallback(
    (skinId: CharacterSkinId): boolean => {
      const item = COLLECTION_CHARACTER_SKINS.find((c) => c.id === skinId);
      if (!item) return false;
      const curBp = battlePassRef.current;
      const owned = curBp.ownedCharacterSkins ?? ['default'];
      if (item.isDefault || owned.includes(skinId)) {
        handleEquipCharacterSkin(skinId);
        return true;
      }
      const curR = rewardsRef.current;
      if (item.coinPrice && item.coinPrice > 0) {
        if (curR.walletCoins < item.coinPrice) return false;
        commitRewards({ ...curR, walletCoins: curR.walletCoins - item.coinPrice });
      } else if (item.diamondPrice && item.diamondPrice > 0) {
        if ((curR.diamonds ?? 0) < item.diamondPrice) return false;
        commitRewards({ ...curR, diamonds: (curR.diamonds ?? 0) - item.diamondPrice });
      } else {
        return false;
      }
      commitBattlePass({
        ...curBp,
        ownedCharacterSkins: [...owned, skinId],
        cosmetics: {
          ...curBp.cosmetics,
          characterSkin: skinId,
          dragonSkin: skinId === 'dragon-rider',
        },
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitBattlePass, handleEquipCharacterSkin, recordAchievementProgress]
  );

  const handleEquipBpTrail = useCallback(
    (trailId: BpTrailId) => {
      const curBp = battlePassRef.current;
      if (trailId !== 'none' && !curBp.ownedTrails.includes(trailId)) return;
      commitBattlePass({
        ...curBp,
        cosmetics: { ...curBp.cosmetics, trail: trailId },
      });
    },
    [commitBattlePass]
  );

  const handleBuyCollectionTrail = useCallback(
    (trailId: BpTrailId): boolean => {
      const item = COLLECTION_TRAILS.find((t) => t.id === trailId);
      if (!item) return false;
      const curBp = battlePassRef.current;
      if (item.isDefault || curBp.ownedTrails.includes(trailId)) {
        handleEquipBpTrail(trailId);
        return true;
      }
      const curR = rewardsRef.current;
      if (item.coinPrice && item.coinPrice > 0) {
        if (curR.walletCoins < item.coinPrice) return false;
        commitRewards({ ...curR, walletCoins: curR.walletCoins - item.coinPrice });
      } else if (item.diamondPrice && item.diamondPrice > 0) {
        if ((curR.diamonds ?? 0) < item.diamondPrice) return false;
        commitRewards({ ...curR, diamonds: (curR.diamonds ?? 0) - item.diamondPrice });
      } else {
        return false;
      }
      commitBattlePass({
        ...curBp,
        ownedTrails: [...curBp.ownedTrails, trailId],
        cosmetics: { ...curBp.cosmetics, trail: trailId },
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      return true;
    },
    [commitRewards, commitBattlePass, handleEquipBpTrail, recordAchievementProgress]
  );

  // Account & Profile handlers (Guest Mobile Storage, Real Firebase Auth, Profile Edit, Logout)
  const handleContinueAsGuest = useCallback(
    async (name: string, flag: string) => {
      // Switching Google -> Guest: flush Google data to Firestore & sign out WITHOUT deleting Google data!
      if (profileRef.current.mode === 'firebase' && profileRef.current.uid) {
        try {
          await setRiderPresence(profileRef.current.uid, false);
          await syncNowToCloud(true);
        } catch {
          // Best-effort flush before switching
        }
        try {
          await signOutReal();
        } catch {
          // ignore sign-out error
        }
        lastHydratedUidRef.current = null;
        cloudDocExistsRef.current = false;
      }

      const cleanName = name.trim().slice(0, 40) || 'Guest Rider';
      const cleanFlag = flag || '🇵🇰';

      // Restore existing saved Guest profile from Mobile Storage if present (NEVER overwrite with Google data!)
      const existingGuest = loadGuestSaveFromStorage();
      let activeGuestId = '';
      if (existingGuest) {
        activeGuestId = existingGuest.guestId;
        hydrateFromGuestSave(existingGuest, cleanName, cleanFlag);
        saveGuestSnapshotToStorage(existingGuest.guestId, getFullLocalSnapshot());
      } else {
        const guestId = getOrCreateGuestId();
        activeGuestId = guestId;
        resetInMemoryGameStateToFreshDefaults();
        const freshGuest: PlayerProfileState = {
          mode: 'guest',
          uid: guestId,
          name: cleanName,
          flag: cleanFlag,
          photoUrl: '',
          email: '',
          provider: null,
          totalGames: 0,
          totalWins: 0,
          totalDistance: 0,
          playerLevel: 1,
          playerXp: 0,
          hasChosenAccount: true,
        };
        profileRef.current = freshGuest;
        setProfile(freshGuest);
        saveGuestSnapshotToStorage(guestId, getFullLocalSnapshot());
      }

      setLastAccountMode('guest');
      setCloudSyncStatus('guest');
      pushRealLeaderboard({
        uid: activeGuestId,
        name: cleanName,
        flag: cleanFlag,
        isGuest: true,
        coins: rewardsRef.current.walletCoins,
        level: profileRef.current.playerLevel,
        totalScore: rankRef.current.totalScore,
        endlessDistance: bestEndlessDistanceRef.current,
        missionsCompleted: totalMissionsCompletedRef.current,
      });
      showWelcomeBanner(`Welcome, ${cleanName} (Guest · Saved on Device)`);
    },
    [
      getFullLocalSnapshot,
      hydrateFromGuestSave,
      pushRealLeaderboard,
      resetInMemoryGameStateToFreshDefaults,
      showWelcomeBanner,
      syncNowToCloud,
    ]
  );

  const handleUpdateProfile = useCallback(
    (name: string, flag: string, photoUrl?: string) => {
      const safeName = name.trim().slice(0, 40) || 'Karachi Rider';
      const safeFlag = flag || '🇵🇰';
      const nextPhotoUrl =
        photoUrl !== undefined ? photoUrl.slice(0, 500) : profileRef.current.photoUrl;
      commitProfile({
        ...profileRef.current,
        name: safeName,
        flag: safeFlag,
        photoUrl: nextPhotoUrl,
      });
      pushRealLeaderboard({ name: safeName, flag: safeFlag });
      if (profileRef.current.mode === 'firebase' && profileRef.current.uid) {
        void syncNowToCloud(true);
        void syncProfileToCurrentWeeklyTournament({
          uid: profileRef.current.uid,
          name: safeName,
          flag: safeFlag,
          photoUrl: nextPhotoUrl,
          equippedFrame: rankRef.current.equippedFrame,
          equippedTitleId: achievementsRef.current.equippedTitleId ?? '',
        });
      }
    },
    [commitProfile, pushRealLeaderboard, syncNowToCloud]
  );

  /** Hidden Developer-Only Admin Reset: deletes all test player records, resets leaderboard, weekly tournament, coins & diamonds to 0 */
  const handleDeveloperAdminReset = useCallback(async () => {
    const curProf = profileRef.current;
    if (curProf.mode !== 'firebase' || !curProf.uid) {
      throw new Error('Admin Firebase login required.');
    }

    // Cancel any pending debounced save before wiping Firestore
    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }

    await executeDeveloperAdminReset();

    // Reset all in-memory player state to fresh 0 Coins / 0 Diamonds / 0 Score (keeps game design, bikes, maps, ranks, rewards & targets untouched)
    resetInMemoryGameStateToFreshDefaults();

    const zeroedRewards: RewardsState = {
      ...rewardsRef.current,
      walletCoins: 0,
      diamonds: 0,
    };
    rewardsRef.current = zeroedRewards;
    saveRewardsState(zeroedRewards);
    setRewards(zeroedRewards);

    const freshAdminProfile: PlayerProfileState = {
      ...curProf,
      totalGames: 0,
      totalWins: 0,
      totalDistance: 0,
      playerLevel: 1,
      playerXp: 0,
      hasChosenAccount: true,
    };
    profileRef.current = freshAdminProfile;
    setProfile(freshAdminProfile);

    setConquerorSlots([]);
    setTournamentEntries([]);
    setLastWeekWinnerName(null);

    cloudDocExistsRef.current = false;
    lastHydratedUidRef.current = curProf.uid;
    localWriteVersionRef.current = 0;
    lastSyncedWriteVersionRef.current = 0;

    await syncNowToCloud(true, true);
    pushRealLeaderboard({
      uid: curProf.uid,
      name: freshAdminProfile.name,
      flag: freshAdminProfile.flag,
      isGuest: false,
      coins: 0,
      level: 1,
      missionScore: 0,
      endlessScore: 0,
      totalScore: 0,
      missionsCompleted: 0,
      endlessDistance: 0,
      conquerorSeasonScore: 0,
      conquerorSlotNumber: 0,
      conquerorSeasonLabel: '',
      conquerorReachedAt: 0,
      equippedFrame: 'none',
      equippedTitleId: '',
    });

    showWelcomeBanner('Admin Reset Complete — All Player Data Cleared ✅');
  }, [
    pushRealLeaderboard,
    resetInMemoryGameStateToFreshDefaults,
    showWelcomeBanner,
    syncNowToCloud,
  ]);

  /** Hidden Developer-Only Admin Gift: sends Diamonds to any player by UID (KHI-XXXX-XXX or Firebase UID) */
  const handleDeveloperAdminGift = useCallback(
    async (playerUid: string, diamondAmount: number): Promise<AdminGiftResult> => {
      const curProf = profileRef.current;
      if (curProf.mode !== 'firebase' || !curProf.uid) {
        throw new Error('Admin Firebase login required.');
      }
      const result = await executeAdminGiftDiamonds(playerUid, diamondAmount);
      if (result.targetUid === curProf.uid) {
        const nextRewards: RewardsState = {
          ...rewardsRef.current,
          diamonds: result.newDiamonds,
        };
        rewardsRef.current = nextRewards;
        saveRewardsState(nextRewards);
        setRewards(nextRewards);
      }
      showWelcomeBanner(
        `Sent +${result.addedDiamonds.toLocaleString()} 💎 to ${result.targetName}`
      );
      return result;
    },
    [showWelcomeBanner]
  );

  /** Syncs local Diamonds immediately when developer admin approves a Diamond SHOP payment request */
  const handleAdminPaymentApproved = useCallback(
    (result: AdminGiftResult) => {
      const curProf = profileRef.current;
      if (curProf.mode === 'firebase' && curProf.uid && result.targetUid === curProf.uid) {
        const nextRewards: RewardsState = {
          ...rewardsRef.current,
          diamonds: result.newDiamonds,
        };
        rewardsRef.current = nextRewards;
        saveRewardsState(nextRewards);
        setRewards(nextRewards);
      }
      showWelcomeBanner(
        `Approved +${result.addedDiamonds.toLocaleString()} 💎 for ${result.targetName}`
      );
    },
    [showWelcomeBanner]
  );

  /** Logs out current session ONLY (Google OR Guest) — NEVER deletes saved Cloud or Mobile Storage data! */
  const handleLogoutFirebase = useCallback(async () => {
    const curProf = profileRef.current;

    if (curProf.mode === 'firebase' && curProf.uid) {
      // Save final cloud snapshot & mark Offline before signing out so zero progress is lost!
      try {
        await setRiderPresence(curProf.uid, false);
        await syncNowToCloud(true);
      } catch {
        // Best-effort final sync
      }
      await signOutReal();
    } else if (auth?.currentUser) {
      await signOutReal();
    } else if (curProf.mode === 'guest' && curProf.hasChosenAccount) {
      // Flush final Guest snapshot to Mobile Storage — NEVER delete saved Guest data!
      const guestId = curProf.uid || getOrCreateGuestId();
      saveGuestSnapshotToStorage(guestId, getFullLocalSnapshot());
    }

    // Clear ONLY the active session (saved Cloud & Guest data remain intact)
    setGoogleStartupError(null);
    setAuthInitDone(true);
    setLastAccountMode('none');
    lastHydratedUidRef.current = null;
    cloudDocExistsRef.current = false;

    const clearedSession: PlayerProfileState = {
      ...loadLocalProfile(),
      hasChosenAccount: false,
    };
    profileRef.current = clearedSession;
    setProfile(clearedSession);
    resetInMemoryGameStateToFreshDefaults();
    setCloudSyncStatus(
      typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'guest'
    );
    showWelcomeBanner(
      curProf.mode === 'firebase'
        ? 'Logged Out — Your Google Data Is Safely Saved in Firebase Cloud ✅'
        : 'Logged Out — Your Guest Data Is Safely Saved on This Device ✅'
    );
  }, [getFullLocalSnapshot, syncNowToCloud, resetInMemoryGameStateToFreshDefaults, showWelcomeBanner]);

  // Consume 1 of each available bonus power-up from Daily Reward / Spin Wheel / Missions / Shop at race start
  const handleConsumeStartBonuses = useCallback(() => {
    const cur = rewardsRef.current;
    const useShield = cur.bonusInventory.shield > 0;
    const useMagnet = cur.bonusInventory.magnet > 0;
    const useNitro = cur.bonusInventory.nitro > 0;
    const usePetrol = cur.bonusInventory.petrolFull > 0;
    const useExtraHeart = (cur.bonusInventory.extraHeart ?? 0) > 0;

    if (useShield || useMagnet || useNitro || usePetrol || useExtraHeart) {
      commitRewards({
        ...cur,
        bonusInventory: {
          shield: Math.max(0, cur.bonusInventory.shield - (useShield ? 1 : 0)),
          magnet: Math.max(0, cur.bonusInventory.magnet - (useMagnet ? 1 : 0)),
          nitro: Math.max(0, cur.bonusInventory.nitro - (useNitro ? 1 : 0)),
          petrolFull: Math.max(0, cur.bonusInventory.petrolFull - (usePetrol ? 1 : 0)),
          extraHeart: Math.max(0, (cur.bonusInventory.extraHeart ?? 0) - (useExtraHeart ? 1 : 0)),
        },
      });
    }

    return {
      shield: useShield,
      magnet: useMagnet,
      nitro: useNitro,
      petrolFull: usePetrol,
      extraHeart: useExtraHeart,
    };
  }, [commitRewards]);

  // Helper: consume 1 VALKYRIE trial run if player races it via Day 7 Trial
  const consumeSuperBikeTrialIfNeeded = useCallback(
    (bikeId: BikeId) => {
      const cur = rewardsRef.current;
      const norm = normalizeBikeId(bikeId);
      const permanentlyUnlocked =
        isBikeUnlocked(norm, maxCompletedLevel) || cur.ownedBikes.includes(norm);
      if (norm === 'valkyrie' && !permanentlyUnlocked && cur.superBikeTrialRuns > 0) {
        commitRewards({
          ...cur,
          superBikeTrialRuns: cur.superBikeTrialRuns - 1,
        });
      }
    },
    [commitRewards, maxCompletedLevel]
  );

  const ensureValidSelectedBikeForGarage = useCallback(() => {
    const cur = rewardsRef.current;
    const norm = normalizeBikeId(selectedBike);
    const permanentlyUnlocked =
      isBikeUnlocked(norm, maxCompletedLevel) || cur.ownedBikes.includes(norm);
    const hasTrial = norm === 'valkyrie' && cur.superBikeTrialRuns > 0;
    if (!permanentlyUnlocked && !hasTrial) {
      handleSelectBike('fzn-turbo');
    }
  }, [selectedBike, maxCompletedLevel, handleSelectBike]);

  // Confirm active equipped Bike, Skin, Helmet, Jacket & Character Skin from Firebase on race start
  const refreshEquippedLoadoutFromFirebase = useCallback(() => {
    const curProf = profileRef.current;
    if (curProf.mode !== 'firebase' || !curProf.uid) return;
    if (cloudSyncInFlightRef.current || saveDebounceTimerRef.current !== null) return;
    const uid = curProf.uid;
    void fetchCloudSave(uid).then((res) => {
      if (res.status !== 'found') return;
      if (profileRef.current.uid !== uid) return;
      if (cloudSyncInFlightRef.current || saveDebounceTimerRef.current !== null) return;
      const cloud = res.doc;
      const curR = rewardsRef.current;
      const cloudBike = cloud.selectedBike ? normalizeBikeId(cloud.selectedBike) : 'fzn-turbo';
      if (
        cloudBike !== selectedBikeRef.current &&
        (cloudBike === 'fzn-turbo' || curR.ownedBikes.includes(cloudBike))
      ) {
        selectedBikeRef.current = cloudBike;
        setSelectedBike(cloudBike);
      }
      const curS = shopRef.current;
      if (
        cloud.equippedSkin &&
        cloud.equippedSkin !== curS.equippedSkin &&
        (cloud.equippedSkin === 'default' || curS.ownedSkins.includes(cloud.equippedSkin))
      ) {
        const nextShop = { ...curS, equippedSkin: cloud.equippedSkin };
        shopRef.current = nextShop;
        setShop(nextShop);
      }
      const curBp = battlePassRef.current;
      const nextHelmet = cloud.equippedHelmet || curBp.cosmetics.helmet;
      const nextJacket = cloud.equippedJacket || curBp.cosmetics.jacket;
      const nextTrail = cloud.equippedTrail || curBp.cosmetics.trail;
      const nextCharSkin = cloud.equippedCharacterSkin || curBp.cosmetics.characterSkin;
      if (
        nextHelmet !== curBp.cosmetics.helmet ||
        nextJacket !== curBp.cosmetics.jacket ||
        nextTrail !== curBp.cosmetics.trail ||
        nextCharSkin !== curBp.cosmetics.characterSkin
      ) {
        const nextBp: BattlePassState = {
          ...curBp,
          cosmetics: {
            ...curBp.cosmetics,
            helmet: nextHelmet,
            jacket: nextJacket,
            trail: nextTrail,
            characterSkin: nextCharSkin,
            dragonSkin: nextCharSkin === 'dragon-rider',
          },
        };
        battlePassRef.current = nextBp;
        setBattlePass(nextBp);
      }
    });
  }, []);

  const handleStartRace = useCallback(() => {
    ensureValidSelectedBikeForGarage();
    refreshEquippedLoadoutFromFirebase();
    consumeSuperBikeTrialIfNeeded(selectedBikeRef.current);
    setScreen('PLAYING');
  }, [ensureValidSelectedBikeForGarage, refreshEquippedLoadoutFromFirebase, consumeSuperBikeTrialIfNeeded]);

  const handleNextLevel = useCallback(
    (nextLevelId: number) => {
      ensureValidSelectedBikeForGarage();
      refreshEquippedLoadoutFromFirebase();
      consumeSuperBikeTrialIfNeeded(selectedBikeRef.current);
      setGameMode('level');
      setCurrentLevelId(Math.min(5, nextLevelId));
      setScreen('PLAYING');
    },
    [ensureValidSelectedBikeForGarage, refreshEquippedLoadoutFromFirebase, consumeSuperBikeTrialIfNeeded]
  );

  const handleLaunchEndless = useCallback(() => {
    ensureValidSelectedBikeForGarage();
    refreshEquippedLoadoutFromFirebase();
    consumeSuperBikeTrialIfNeeded(selectedBikeRef.current);
    setGameMode('endless');
    setScreen('PLAYING');
  }, [ensureValidSelectedBikeForGarage, refreshEquippedLoadoutFromFirebase, consumeSuperBikeTrialIfNeeded]);

  // Bike Custom System: Unlock a custom option once (Coins or Diamonds) for ALL bikes & Save Per-Bike config to Firebase
  const handleBuyBikeCustomOption = useCallback(
    (optionKey: string, price: number, currency: BikeCustomCurrency): boolean => {
      if (price <= 0) return true;
      const curCustom = bikeCustomStateRef.current;
      if (curCustom.unlockedOptionIds.includes(optionKey)) return true;

      const curRewards = rewardsRef.current;
      if (currency === 'diamonds') {
        if ((curRewards.diamonds ?? 0) < price) return false;
        commitRewards({
          ...curRewards,
          diamonds: (curRewards.diamonds ?? 0) - price,
        });
      } else {
        if (curRewards.walletCoins < price) return false;
        commitRewards({
          ...curRewards,
          walletCoins: curRewards.walletCoins - price,
        });
      }

      const nextCustom: BikeCustomState = {
        ...curCustom,
        unlockedOptionIds: Array.from(new Set([...curCustom.unlockedOptionIds, optionKey])).slice(
          0,
          60
        ),
      };
      bikeCustomStateRef.current = nextCustom;
      setBikeCustomState(nextCustom);
      markCloudDirty();
      void syncNowToCloud(true);
      return true;
    },
    [commitRewards, markCloudDirty, syncNowToCloud]
  );

  const handleSaveBikeCustom = useCallback(
    (bikeId: BikeId, config: BikeCustomConfig) => {
      const normId = normalizeBikeId(bikeId);
      const cleanCfg = sanitizeBikeCustomConfig(config);
      const curCustom = bikeCustomStateRef.current;
      const nextCustom: BikeCustomState = {
        ...curCustom,
        byBike: {
          ...curCustom.byBike,
          [normId]: cleanCfg,
        },
      };
      bikeCustomStateRef.current = nextCustom;
      setBikeCustomState(nextCustom);
      markCloudDirty();
      void syncNowToCloud(true);
    },
    [markCloudDirty, syncNowToCloud]
  );

  // Rewarded Video Ad (+1 Diamond ONLY after watching full video on Diamond / Royal Pass page)
  const handleRewardedAdDiamondEarned = useCallback(() => {
    const curRewards = rewardsRef.current;
    commitRewards({
      ...curRewards,
      diamonds: (curRewards.diamonds ?? 0) + 1,
    });
    markCloudDirty();
    void syncNowToCloud(true);
  }, [commitRewards, markCloudDirty, syncNowToCloud]);

  const handleGooglePlayDiamondsPurchased = useCallback(
    async (pack: DiamondShopPack): Promise<void> => {
      const addAmount = Math.max(0, Math.floor(pack.totalDiamonds));
      if (addAmount <= 0) return;

      const curRewards = rewardsRef.current;
      commitRewards({
        ...curRewards,
        diamonds: (curRewards.diamonds ?? 0) + addAmount,
      });
      recordAchievementProgress({ addDiamonds: addAmount, addShopPurchases: 1 });
      markCloudDirty();

      if (inFlightCloudSavePromiseRef.current) {
        try {
          await inFlightCloudSavePromiseRef.current;
        } catch {
          // Proceed with fresh sync attempt
        }
      }
      await syncNowToCloud(true);
    },
    [commitRewards, recordAchievementProgress, markCloudDirty, syncNowToCloud]
  );

  const handleGooglePlayRoyalPassPurchased = useCallback(
    async (with25Levels: boolean): Promise<void> => {
      const curBp = battlePassRef.current;
      const nextXp = with25Levels ? Math.max(curBp.xp + 2500, 2400) : curBp.xp;
      commitBattlePass({
        ...curBp,
        xp: nextXp,
        isPremium: true,
        isDiamondPremium: true,
      });
      recordAchievementProgress({ addShopPurchases: 1 });
      markCloudDirty();

      if (inFlightCloudSavePromiseRef.current) {
        try {
          await inFlightCloudSavePromiseRef.current;
        } catch {
          // Proceed with fresh sync attempt
        }
      }
      await syncNowToCloud(true);
    },
    [commitBattlePass, recordAchievementProgress, markCloudDirty, syncNowToCloud]
  );

  const waitingForCloudLoad = !authInitDone || Boolean(googleStartupError);
  const isGoogleLoadingContext =
    getLastAccountMode() === 'firebase' || Boolean(auth?.currentUser);

  const handleRetryGoogleStartupLoad = useCallback(() => {
    const fbUser = auth?.currentUser;
    if (!fbUser) {
      setGoogleStartupError(null);
      setAuthInitDone(true);
      return;
    }
    setGoogleStartupError(null);
    setAuthInitDone(false);
    const isFacebook = fbUser.providerData.some((p) => p.providerId === 'facebook.com');
    const realName =
      (fbUser.displayName || fbUser.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40) ||
      'Karachi Rider';
    void handleFirebaseAuthenticatedUser(
      {
        uid: fbUser.uid,
        name: realName,
        email: fbUser.email || '',
        photoUrl: fbUser.photoURL || '',
        provider: isFacebook ? 'facebook' : 'google',
      },
      false
    ).finally(() => {
      setAuthInitDone(true);
    });
  }, [handleFirebaseAuthenticatedUser]);

  return (
    <main className="w-full h-[100dvh] overflow-hidden bg-[#05070D]">
      {isLoadingApp && <LoadingScreen onComplete={() => setIsLoadingApp(false)} />}

      {/* Wait for Firestore getDoc(users/{UID}) (or Guest local load) to finish BEFORE showing Home */}
      {!isLoadingApp && waitingForCloudLoad && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#070B14] via-[#0F172A] to-[#05070D] text-white px-6 text-center">
          {!googleStartupError ? (
            <>
              <div className="w-14 h-14 rounded-full border-4 border-amber-400/25 border-t-amber-400 animate-spin mb-4 shadow-[0_0_24px_rgba(250,204,21,0.35)]" />
              <h2 className="font-display font-black text-3xl uppercase tracking-wide text-amber-300">
                {isGoogleLoadingContext ? 'Loading Google Data...' : 'Loading Your Data...'}
              </h2>
              <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-300 max-w-xs">
                Loading your Coins, Level, XP, Titles, Bikes, and Customizations...
              </p>
            </>
          ) : (
            <div className="w-full max-w-sm rounded-3xl bg-slate-900/95 border-2 border-rose-400/70 p-5 shadow-2xl">
              <h2 className="font-display font-black text-2xl uppercase tracking-wide text-rose-300">
                Google Load Failed
              </h2>
              <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-200 leading-relaxed">
                {googleStartupError}
              </p>
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  onClick={handleRetryGoogleStartupLoad}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-black text-xs uppercase tracking-wide cursor-pointer"
                >
                  Retry Loading
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogoutFirebase()}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-xs uppercase cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!isLoadingApp && !waitingForCloudLoad && screen === 'HOME' && (
        <HomeScreen
          onStartDirectGame={() => {
            refreshEquippedLoadoutFromFirebase();
            consumeSuperBikeTrialIfNeeded(selectedBike);
            setGameMode('level');
            setScreen('PLAYING');
          }}
          onStartDirectEndless={() => {
            refreshEquippedLoadoutFromFirebase();
            consumeSuperBikeTrialIfNeeded(selectedBike);
            setGameMode('endless');
            setScreen('PLAYING');
          }}
          onPlayLevels={() => {
            ensureValidSelectedBikeForGarage();
            setGameMode('level');
            setScreen('BIKE_SELECT');
          }}
          onPlayEndless={() => {
            ensureValidSelectedBikeForGarage();
            setGameMode('endless');
            setScreen('BIKE_SELECT');
          }}
          playerLevel={Math.max(1, Math.min(99, profile.playerLevel || 1))}
          highScore={highScore}
          bestEndlessDistance={bestEndlessDistance}
          totalMissionsCompleted={totalMissionsCompleted}
          endlessUnlocked={endlessUnlocked}
          rewards={rewards}
          missions={missions}
          shop={shop}
          rank={rank}
          conquerorSlots={conquerorSlots}
          achievements={achievements}
          battlePass={battlePass}
          profile={profile}
          cloudSyncStatus={cloudSyncStatus}
          welcomeBanner={welcomeBanner}
          selectedBike={selectedBike}
          maxCompletedLevel={maxCompletedLevel}
          selectedWeather={selectedWeather}
          onSelectWeather={handleSelectWeather}
          onSelectBike={handleSelectBike}
          onMarkShopVisited={handleMarkShopVisited}
          onBuyShopBike={handleBuyShopBike}
          onBuyShopSkin={handleBuyShopSkin}
          onEquipShopSkin={handleEquipShopSkin}
          onEquipBpHelmet={handleEquipBpHelmet}
          onBuyCollectionHelmet={handleBuyCollectionHelmet}
          onEquipBpJacket={handleEquipBpJacket}
          onBuyCollectionJacket={handleBuyCollectionJacket}
          onEquipCharacterSkin={handleEquipCharacterSkin}
          onBuyCollectionCharacterSkin={handleBuyCollectionCharacterSkin}
          onEquipBpTrail={handleEquipBpTrail}
          onBuyCollectionTrail={handleBuyCollectionTrail}
          onEquipProfileFrame={handleEquipProfileFrame}
          onBuyShopPowerUp={handleBuyShopPowerUp}
          onBuyStarterPack={handleBuyStarterPack}
          onBuyLuckyBox={handleBuyLuckyBox}
          onClaimAchievement={handleClaimAchievement}
          onApplyTitle={handleApplyTitle}
          bikeCustomState={bikeCustomState}
          onBuyBikeCustomOption={handleBuyBikeCustomOption}
          onSaveBikeCustom={handleSaveBikeCustom}
          lastWeekWinnerName={lastWeekWinnerName}
          tournamentEntries={tournamentEntries}
          tournamentLoading={tournamentLoading}
          tournamentError={tournamentError}
          onTournamentWeekChanged={(nextWeekId) => setActiveTournamentWeekId(nextWeekId)}
          onBuyPremiumPass={handleBuyPremiumPass}
          onGooglePlayDiamondsPurchased={handleGooglePlayDiamondsPurchased}
          onGooglePlayRoyalPassPurchased={handleGooglePlayRoyalPassPurchased}
          onEarlyUnlockMythicSuit={handleEarlyUnlockMythicSuit}
          onClaimBpReward={handleClaimBpReward}
          onClaimAllBpRewards={handleClaimAllBpRewards}
          onClaimRpMission={handleClaimRpMission}
          onFirebaseAuthSuccess={(u) => handleFirebaseAuthenticatedUser(u, true)}
          onContinueAsGuest={handleContinueAsGuest}
          onUpdateProfile={handleUpdateProfile}
          onLogoutFirebase={handleLogoutFirebase}
          onAdminReset={handleDeveloperAdminReset}
          onAdminGift={handleDeveloperAdminGift}
          onAdminPaymentApproved={handleAdminPaymentApproved}
          shouldAutoShowDaily={shouldAutoShowDaily}
          onDailyAutoShown={() => setShouldAutoShowDaily(false)}
          onClaimDaily={handleClaimDaily}
          onSpinStarted={handleSpinStarted}
          onSpinWon={handleSpinWon}
          onClaimDailyMission={handleClaimDailyMission}
          onClaimWeeklyMission={handleClaimWeeklyMission}
          onRewardedDiamondAdEarned={handleRewardedAdDiamondEarned}
        />
      )}

      {!isLoadingApp && !waitingForCloudLoad && screen === 'BIKE_SELECT' && (
        <BikeSelectScreen
          mode={gameMode}
          selectedBike={selectedBike}
          selectedLevelId={currentLevelId}
          maxCompletedLevel={maxCompletedLevel}
          playerLevel={Math.max(1, Math.min(99, profile.playerLevel || 1))}
          walletCoins={rewards.walletCoins}
          diamonds={rewards.diamonds ?? 0}
          ownedBikes={rewards.ownedBikes}
          superBikeTrialRuns={rewards.superBikeTrialRuns}
          superBikeSkinUnlocked={missions.superBikeSkinUnlocked}
          superBikeSkinEquipped={missions.superBikeSkinEquipped}
          onToggleSuperBikeSkin={handleToggleSuperBikeSkin}
          bonusInventory={rewards.bonusInventory}
          battlePass={battlePass}
          equippedSkin={shop.equippedSkin}
          bpCosmetics={battlePass.cosmetics}
          riderName={profile.name}
          bikeCustomState={bikeCustomState}
          onBuyBikeCustomOption={handleBuyBikeCustomOption}
          onSaveBikeCustom={handleSaveBikeCustom}
          onBuyPremiumPass={handleBuyPremiumPass}
          onClaimBpReward={handleClaimBpReward}
          onSelectBike={handleSelectBike}
          onBuyBike={handleBuyBike}
          onSelectLevel={setCurrentLevelId}
          onStartRace={handleStartRace}
          onBack={() => setScreen('HOME')}
        />
      )}

      {!isLoadingApp && !waitingForCloudLoad && screen === 'PLAYING' && (
        <GameScreen
          mode={gameMode}
          levelId={currentLevelId}
          bikeId={selectedBike}
          highScore={highScore}
          bestEndlessDistance={bestEndlessDistance}
          totalMissionsCompleted={totalMissionsCompleted}
          currentUserUid={profile.uid}
          currentIsGuest={profile.mode === 'guest'}
          riderFlag={profile.flag}
          showSwipeHintInitially={showSwipeHint}
          missions={missions}
          dailyMissions={activeDailyMissions}
          superBikeSkinEquipped={missions.superBikeSkinEquipped}
          equippedSkin={shop.equippedSkin}
          bpCosmetics={battlePass.cosmetics}
          bikeCustom={getBikeCustomForBike(bikeCustomState, selectedBike)}
          riderName={profile.name}
          riderPhotoUrl={profile.photoUrl}
          equippedFrame={rank.equippedFrame}
          equippedTitleId={achievements.equippedTitleId}
          rankTotalScore={rank.totalScore}
          initialWeather={selectedWeather}
          rewards={rewards}
          onSpinStarted={handleSpinStarted}
          onSpinWon={handleSpinWon}
          onClaimDailyMission={handleClaimDailyMission}
          onClaimWeeklyMission={handleClaimWeeklyMission}
          onWeatherChange={handleSelectWeather}
          onScoreUpdate={handleScoreUpdate}
          onEndlessDistanceUpdate={handleEndlessDistanceUpdate}
          onRunFinished={handleRunScoreFinished}
          onLevelComplete={handleLevelComplete}
          onNextLevel={handleNextLevel}
          onLaunchEndless={handleLaunchEndless}
          onCoinsEarned={handleCoinsEarned}
          onEndlessDiamondEarned={handleEndlessDiamondEarned}
          onMissionProgress={handleLiveMissionProgress}
          onAchievementProgress={recordAchievementProgress}
          onConsumeStartBonuses={handleConsumeStartBonuses}
          onOpenGarage={() => {
            ensureValidSelectedBikeForGarage();
            setCurrentLevelId((prev) => Math.min(5, Math.max(prev, maxCompletedLevel + 1)));
            setScreen('BIKE_SELECT');
          }}
          onHome={() => setScreen('HOME')}
        />
      )}

      {/* Non-blocking 3-Second In-Game & Menu Achievement Unlock Banner */}
      {!isLoadingApp && <AchievementToast achievement={activeAchievementToast} />}

      {/* Global Rank-Up Celebration Modal ("MUBARAK HO! Tum [Rank] Ban Gaye!") */}
      {!isLoadingApp && rank.pendingRankUps.length > 0 && (
        <RankUpModal
          rankId={rank.pendingRankUps[0]}
          conquerorSlotNumber={rank.conquerorSlotNumber}
          conquerorSeasonLabel={
            rank.equippedConquerorSeasonLabel ||
            rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
            getCurrentConquerorSeasonInfo().conquerorTitleLabel
          }
          conquerorSlotsFull={conquerorSlots.length >= 3 && rank.conquerorSlotNumber === 0}
          onClaimReward={handleClaimRankReward}
          onTriggerConfetti={handleTriggerRankConfetti}
        />
      )}

      {/* Level-Up Celebration Popup ("Level Up! You Are Now Level X" + 50 Coins Reward) */}
      {!isLoadingApp && rank.pendingRankUps.length === 0 && levelUpNotification && (
        <LevelUpModal
          newLevel={levelUpNotification.newLevel}
          coinsRewarded={levelUpNotification.coinsRewarded}
          onClose={() => setLevelUpNotification(null)}
          onTriggerConfetti={handleTriggerRankConfetti}
        />
      )}

      {/* Achievement Unlock Celebration Popup ("Achievement Unlocked! You Got Title - [Title Name] + [Gift]") */}
      {!isLoadingApp &&
        screen !== 'PLAYING' &&
        rank.pendingRankUps.length === 0 &&
        !levelUpNotification &&
        pendingAchievementPopups.length > 0 && (
          <AchievementUnlockModal
            achievement={pendingAchievementPopups[0]}
            onApplyTitle={handleApplyTitle}
            onClose={() => setPendingAchievementPopups((prev) => prev.slice(1))}
            onTriggerConfetti={handleTriggerRankConfetti}
          />
        )}

      {/* Weekly Tournament Automatic End-of-Week Result Popup */}
      {!isLoadingApp &&
        screen !== 'PLAYING' &&
        rank.pendingRankUps.length === 0 &&
        !levelUpNotification &&
        pendingAchievementPopups.length === 0 &&
        tournamentResultOutcome && (
          <TournamentResultModal
            outcome={tournamentResultOutcome}
            onEquipWeeklyKing={(frameId, titleId) => {
              handleEquipProfileFrame(frameId);
              handleApplyTitle(titleId);
            }}
            onClose={() => setTournamentResultOutcome(null)}
            onTriggerConfetti={handleTriggerRankConfetti}
          />
        )}

      <ConfettiBurst triggerKey={rankConfettiKey} />
    </main>
  );
}
