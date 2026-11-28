import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart,
  Home,
  Volume2,
  VolumeX,
  Fuel,
  RotateCcw,
  Trophy,
  ChevronRight,
  Siren,
  Sparkles,
  Bike,
  Gauge,
  Crown,
  Infinity as InfinityIcon,
  Move,
  Shield,
  Magnet,
  Flame,
  Coins,
  Target,
  CheckCircle2,
  Pause,
  Play,
  Sun,
  CloudRain,
  Moon,
  Megaphone,
  Share2,
  Disc3,
  BarChart3,
  ArrowUp,
  ArrowDown,
  Gem,
} from 'lucide-react';
import {
  BuildingSpec,
  PuffParticle,
  ROAD_PERSP_K,
  createBuilding,
  drawKarachiSky,
  drawPerspectiveBuilding,
  drawRearBikeAndRider,
  drawThreeLaneRoad,
  drawWeatherOverlay,
  laneToRoadU,
} from '../game/drawKarachi';
import {
  BiryaniBagEntity,
  ChaiWalaEntity,
  CoinEntity,
  FloatingText,
  LaneIndex,
  PetrolEntity,
  PowerUpEntity,
  PowerUpType,
  ShortcutEntity,
  TrafficVehicle,
  VehicleType,
  drawBikePowerUpEffects,
  drawBiryaniBag,
  drawChaiWalaTray,
  drawGoldenCoin,
  drawPetrolBottle,
  drawPoliceCarBehind,
  drawPowerUp,
  drawShortcutGate,
  drawTrafficVehicle,
} from '../game/drawEntities';
import {
  BikeId,
  GameMode,
  LevelTheme,
  WeatherType,
  getBikeConfig,
  getLevelConfig,
  markSwipeHintSeen,
} from '../game/config';
import { sound } from '../game/sound';
import {
  DailyMissionWithProgress,
  MissionsState,
  WeeklyMissionWithProgress,
  countClaimableMissions,
} from '../game/missions';
import { RewardsState, SpinSegment } from '../game/rewards';
import { BikeSkinId } from '../game/shop';
import { BpCosmeticsLoadout } from '../game/battlePass';
import { BikeCustomConfig } from '../game/bikeCustom';
import { ProfileFrameId, getRankProgress } from '../game/rank';
import { AchievementStatUpdate } from '../game/achievements';
import { LeaderboardModal } from './LeaderboardModal';
import { SpinWheelModal } from './SpinWheelModal';
import { MissionsModal } from './MissionsModal';
import { RankBadge } from './RankBadge';
import { ConfettiBurst } from './ConfettiBurst';
import { SpinningCoin3D } from './CoinEffects';

interface GameScreenProps {
  mode: GameMode;
  levelId: number;
  bikeId: BikeId;
  highScore: number;
  bestEndlessDistance?: number;
  totalMissionsCompleted?: number;
  currentUserUid?: string | null;
  currentIsGuest?: boolean;
  riderFlag?: string;
  showSwipeHintInitially: boolean;
  missions?: MissionsState;
  dailyMissions?: DailyMissionWithProgress[];
  superBikeSkinEquipped?: boolean;
  equippedSkin?: BikeSkinId;
  bpCosmetics?: BpCosmeticsLoadout;
  bikeCustom?: BikeCustomConfig;
  riderName?: string;
  riderPhotoUrl?: string;
  equippedFrame?: ProfileFrameId;
  equippedTitleId?: string | null;
  rankTotalScore?: number;
  initialWeather?: WeatherType;
  rewards?: RewardsState;
  onSpinStarted?: (mode: 'free' | 'coins' | 'diamonds') => boolean;
  onSpinWon?: (segment: SpinSegment) => string;
  onClaimDailyMission?: (mission: DailyMissionWithProgress) => void;
  onClaimWeeklyMission?: (mission: WeeklyMissionWithProgress) => void;
  onWeatherChange?: (weather: WeatherType) => void;
  onScoreUpdate: (score: number) => void;
  onEndlessDistanceUpdate?: (distanceMeters: number) => void;
  onRunFinished?: (score: number, isWin?: boolean) => void;
  onLevelComplete: (completedLevelId: number, score: number) => void;
  onNextLevel: (nextLevelId: number) => void;
  onLaunchEndless: () => void;
  onOpenGarage: () => void;
  onHome: () => void;
  onCoinsEarned?: (coins: number) => void;
  onEndlessDiamondEarned?: (diamonds: number) => void;
  onMissionProgress?: (update: {
    addCoins?: number;
    addNearMiss?: number;
    noCrashMeters?: number;
  }) => void;
  onAchievementProgress?: (update: AchievementStatUpdate) => void;
  onConsumeStartBonuses?: () => {
    shield: boolean;
    magnet: boolean;
    nitro: boolean;
    petrolFull: boolean;
    extraHeart?: boolean;
  };
}

const Z_NEAR = 1.0;
const Z_FAR = 36.0;
const BIKE_P = 0.65;
const BIKE_Z = 1 / (1 / Z_FAR + BIKE_P * (1 / Z_NEAR - 1 / Z_FAR));
const BIKE_REF_SCALE = (BIKE_P + ROAD_PERSP_K) / (1 + ROAD_PERSP_K);
const ALL_LANES: LaneIndex[] = [0, 1, 2, 3];
const START_LANE: LaneIndex = 1; // Left-Center (38% of road width)

const JUMP_VELOCITY = 610;
const GRAVITY = 1780;
const FAST_FALL_VELOCITY = -980;
const PETROL_DRAIN_PER_SEC = 3.2;
const INVULN_DURATION = 2.0;
const POLICE_INTERVAL_METERS = 300;
const POLICE_COINS_TO_ESCAPE = 5;

// Real-bike gradual speed constants
const START_SPEED_KMH = 30;
const KMH_PER_100M = 2;
const ACCEL_KMH_PER_FRAME = 0.1; // smooth ~0.1 km/h per 60fps frame
const CRASH_SLOW_DURATION = 2.0; // drop to 30 km/h for 2 seconds after hitting traffic

// Step 5 Power-Up constants
const SHIELD_INTERVAL_METERS = 400;
const MAGNET_INTERVAL_METERS = 500;
const DOUBLE_COIN_FIRST_METERS = 180;
const DOUBLE_COIN_INTERVAL_METERS = 450;
const NITRO_FIRST_METERS = 280;
const NITRO_INTERVAL_METERS = 550;
const SHIELD_DURATION = 5.0;
const MAGNET_DURATION = 5.0;
const DOUBLE_COIN_DURATION = 10.0;
const NITRO_DURATION = 3.0;
const NITRO_SPEED_KMH = 140;

function kmhToWorldSpeed(kmh: number): number {
  return 2.4 + (kmh / 100) * 11.5;
}

// Endless Mode smooth time-based speed progression:
// 0s = 60, 30s = 80, 60s (1 min) = 100, 90s = 125, 120s (2 min) = 150, 150s = 175, 180s (3 min) = 200+
const ENDLESS_START_SPEED_KMH = 60;

function getEndlessTargetKmh(elapsedSec: number): number {
  const t = Math.max(0, elapsedSec);
  if (t <= 60) {
    // 0s -> 60s: 60 -> 100 KM/H smoothly (+20 every 30s)
    return 60 + (t / 60) * 40;
  }
  if (t <= 120) {
    // 60s -> 120s: 100 -> 150 KM/H smoothly (+25 every 30s)
    return 100 + ((t - 60) / 60) * 50;
  }
  if (t <= 180) {
    // 120s -> 180s: 150 -> 200 KM/H smoothly (+25 every 30s)
    return 150 + ((t - 120) / 60) * 50;
  }
  // 180s+: climbs smoothly past 200+ KM/H up to 250 KM/H
  return Math.min(250, 200 + ((t - 180) / 30) * 10);
}

function kmhToEndlessWorldSpeed(kmh: number): number {
  // Smooth perspective speed so distant vehicles remain clearly visible from afar even at 200+ KM/H
  return 5.2 + Math.min(260, Math.max(40, kmh)) * 0.068;
}

// Step 9 Weather & Endless 500m Random Weather constants
const ENDLESS_WEATHER_INTERVAL_METERS = 500;
const WEATHER_WARN_SECONDS = 5.0;
const WEATHER_OPTIONS: WeatherType[] = ['sunny', 'rainy', 'night'];

// Step 10 Horn & Karachi Funny Touch constants
const HORN_COOLDOWN_SEC = 3.0;
const HORN_DODGE_DURATION = 1.0;
const KARACHI_FUNNY_POPUPS = [
  'Watch Out! Moving Fast!',
  'Saved the Biryani!',
  'Full Saddar Express Speed!',
  'Time for Quetta Tea!',
];

function getWeatherBannerLabel(w: WeatherType): string {
  if (w === 'rainy') return 'Rain Started! ☔';
  if (w === 'night') return 'Night Mode! 🌙';
  return 'Sunny Skies! ☀️';
}

const ENDLESS_THEMES: LevelTheme[] = ['saddar', 'tariq', 'clifton', 'highway'];

const VEHICLE_TYPES: VehicleType[] = ['rickshaw', 'car', 'bus', 'truck', 'chingchi'];
const HIGHWAY_VEHICLE_TYPES: VehicleType[] = ['truck', 'truck', 'truck', 'truck', 'bus', 'car', 'truck', 'car'];
const CAR_COLORS = ['#F8FAFC', '#CBD5E1', '#38BDF8', '#F87171', '#A7F3D0'];
const BUS_COLORS = ['#0D9488', '#16A34A', '#2563EB'];
const TRUCK_COLORS = ['#DC2626', '#F59E0B', '#0891B2'];
const CHINGCHI_COLORS = ['#E11D48', '#2563EB', '#15803D'];

function pickVehicleType(theme: LevelTheme): VehicleType {
  const pool = theme === 'highway' ? HIGHWAY_VEHICLE_TYPES : VEHICLE_TYPES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickVehicleColor(type: VehicleType): string {
  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];
  switch (type) {
    case 'car':
      return pick(CAR_COLORS);
    case 'bus':
      return pick(BUS_COLORS);
    case 'truck':
      return pick(TRUCK_COLORS);
    case 'chingchi':
      return pick(CHINGCHI_COLORS);
    case 'rickshaw':
      return '#FACC15';
  }
}

interface HudSnapshot {
  score: number;
  coins: number;
  hearts: number;
  maxHearts: number;
  distanceMeters: number;
  petrol: number;
  speedKmh: number;
  speedBarPct: number;
  policeActive: boolean;
  policeCoins: number;
  isNight: boolean;
  weather: WeatherType;
  shieldSec: number;
  magnetSec: number;
  doubleCoinSec: number;
  nitroSec: number;
  powerUpsUsed: number;
  hornCooldownPct: number;
  hornCooldownSec: number;
  activeLane: LaneIndex;
  endlessDiamonds: number;
}

type GameOverReason = 'crash' | 'petrol' | 'police' | null;
type CenterAlertTone = 'gold' | 'sky' | 'green' | 'police' | 'orange' | 'night';
type CenterAlertState = {
  id: number;
  text: string;
  tone: CenterAlertTone;
} | null;
type MissionToastState = {
  id: number;
  text: string;
} | null;

export const GameScreen: React.FC<GameScreenProps> = ({
  mode,
  levelId,
  bikeId,
  highScore,
  bestEndlessDistance = 0,
  totalMissionsCompleted = 0,
  currentUserUid = null,
  currentIsGuest = false,
  riderFlag = '🇵🇰',
  showSwipeHintInitially,
  missions,
  dailyMissions = [],
  superBikeSkinEquipped = false,
  equippedSkin = 'default',
  bpCosmetics,
  bikeCustom,
  riderName = 'KARACHI',
  riderPhotoUrl = '',
  equippedFrame = 'none',
  equippedTitleId = null,
  rankTotalScore = 0,
  initialWeather = 'sunny',
  rewards,
  onSpinStarted,
  onSpinWon,
  onClaimDailyMission,
  onClaimWeeklyMission,
  onWeatherChange,
  onScoreUpdate,
  onEndlessDistanceUpdate,
  onRunFinished,
  onLevelComplete,
  onNextLevel,
  onLaunchEndless,
  onOpenGarage,
  onHome,
  onCoinsEarned,
  onEndlessDiamondEarned,
  onMissionProgress,
  onAchievementProgress,
  onConsumeStartBonuses,
}) => {
  const level = getLevelConfig(levelId);
  const bike = getBikeConfig(bikeId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const [showSwipeHint, setShowSwipeHint] = useState(showSwipeHintInitially);
  const [isPaused, setIsPaused] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const pausedRef = useRef(false);

  // 3, 2, 1, GO! Countdown + Single Top-Center Alert (20% from top, 1.5s) + Mission 2s Toast + Crash FX
  const [countdownText, setCountdownText] = useState<'3' | '2' | '1' | 'GO!' | null>('3');
  const countdownActiveRef = useRef(true);
  const countdownTimersRef = useRef<number[]>([]);

  const [centerAlert, setCenterAlert] = useState<CenterAlertState>(null);
  const centerAlertTimerRef = useRef<number | null>(null);
  const alertIdCounterRef = useRef(1);

  const [missionToast, setMissionToast] = useState<MissionToastState>(null);
  const missionToastTimerRef = useRef<number | null>(null);
  const lastMissionToastAtRef = useRef(0);

  const [crashFlashKey, setCrashFlashKey] = useState(0);
  const [crashBannerVisible, setCrashBannerVisible] = useState(false);
  const crashBannerTimerRef = useRef<number | null>(null);
  const delayedGameOverTimerRef = useRef<number | null>(null);

  const [gameOverSubModal, setGameOverSubModal] = useState<'leaderboard' | 'spin' | null>(null);
  const [shareToast, setShareToast] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const initialWeatherRef = useRef<WeatherType>(initialWeather);
  initialWeatherRef.current = initialWeather;

  const onWeatherChangeRef = useRef(onWeatherChange);
  onWeatherChangeRef.current = onWeatherChange;

  const startingWeather: WeatherType =
    mode === 'level' && level.isNight ? 'night' : initialWeather;

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    coins: 0,
    hearts: 3,
    maxHearts: 3,
    distanceMeters: 0,
    petrol: 100,
    speedKmh: mode === 'endless' ? ENDLESS_START_SPEED_KMH : START_SPEED_KMH,
    speedBarPct: mode === 'endless' ? 24 : 8,
    policeActive: false,
    policeCoins: 0,
    isNight: startingWeather === 'night',
    weather: startingWeather,
    shieldSec: 0,
    magnetSec: 0,
    doubleCoinSec: 0,
    nitroSec: 0,
    powerUpsUsed: 0,
    hornCooldownPct: 0,
    hornCooldownSec: 0,
    activeLane: START_LANE,
    endlessDiamonds: 0,
  });
  const [gameOverReason, setGameOverReason] = useState<GameOverReason>(null);
  const [levelCompleted, setLevelCompleted] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const highScoreRef = useRef(highScore);
  highScoreRef.current = highScore;

  const bestEndlessDistanceRef = useRef(bestEndlessDistance);
  bestEndlessDistanceRef.current = bestEndlessDistance;

  const onEndlessDistanceUpdateRef = useRef(onEndlessDistanceUpdate);
  onEndlessDistanceUpdateRef.current = onEndlessDistanceUpdate;

  const onCoinsEarnedRef = useRef(onCoinsEarned);
  onCoinsEarnedRef.current = onCoinsEarned;
  const onEndlessDiamondEarnedRef = useRef(onEndlessDiamondEarned);
  onEndlessDiamondEarnedRef.current = onEndlessDiamondEarned;

  const onMissionProgressRef = useRef(onMissionProgress);
  onMissionProgressRef.current = onMissionProgress;

  const dailyMissionsRef = useRef(dailyMissions);
  dailyMissionsRef.current = dailyMissions;

  const superBikeSkinEquippedRef = useRef(superBikeSkinEquipped);
  superBikeSkinEquippedRef.current = superBikeSkinEquipped;

  const equippedSkinRef = useRef<BikeSkinId>(equippedSkin);
  equippedSkinRef.current = equippedSkin;

  const bpCosmeticsRef = useRef<BpCosmeticsLoadout | undefined>(bpCosmetics);
  bpCosmeticsRef.current = bpCosmetics;

  const bikeCustomRef = useRef<BikeCustomConfig | undefined>(bikeCustom);
  bikeCustomRef.current = bikeCustom;

  const riderNameRef = useRef<string>(riderName);
  riderNameRef.current = riderName;

  const onRunFinishedRef = useRef(onRunFinished);
  onRunFinishedRef.current = onRunFinished;

  const onAchievementProgressRef = useRef(onAchievementProgress);
  onAchievementProgressRef.current = onAchievementProgress;

  const onConsumeStartBonusesRef = useRef(onConsumeStartBonuses);
  onConsumeStartBonusesRef.current = onConsumeStartBonuses;

  // Strict Single-Message Center Alert (top 20%, 1.5s auto-dismiss, zero stacking!)
  const showCenterAlert = useCallback(
    (text: string, tone: CenterAlertTone = 'gold', durationMs = 1500) => {
      alertIdCounterRef.current += 1;
      setCenterAlert({ id: alertIdCounterRef.current, text, tone });
      if (centerAlertTimerRef.current !== null) {
        window.clearTimeout(centerAlertTimerRef.current);
      }
      centerAlertTimerRef.current = window.setTimeout(() => {
        setCenterAlert(null);
        centerAlertTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  // Brief 2-second live mission progress toast (never pinned permanently over the road!)
  const showMissionToast = useCallback((text: string, force = false) => {
    const now = Date.now();
    if (!force && now - lastMissionToastAtRef.current < 2600) return;
    lastMissionToastAtRef.current = now;
    alertIdCounterRef.current += 1;
    setMissionToast({ id: alertIdCounterRef.current, text });
    if (missionToastTimerRef.current !== null) {
      window.clearTimeout(missionToastTimerRef.current);
    }
    missionToastTimerRef.current = window.setTimeout(() => {
      setMissionToast(null);
      missionToastTimerRef.current = null;
    }, 2000);
  }, []);

  // Crash FX: Red flash + Bike shake + Bottom "Oho! Takra Gaye!" banner (never center!)
  const triggerCrashVisual = useCallback(() => {
    setCrashFlashKey((k) => k + 1);
    setCrashBannerVisible(true);
    if (crashBannerTimerRef.current !== null) {
      window.clearTimeout(crashBannerTimerRef.current);
    }
    crashBannerTimerRef.current = window.setTimeout(() => {
      setCrashBannerVisible(false);
      crashBannerTimerRef.current = null;
    }, 1150);
  }, []);

  const triggerWeatherBanner = useCallback(
    (text: string, weather: WeatherType) => {
      const tone: CenterAlertTone =
        weather === 'rainy' ? 'sky' : weather === 'night' ? 'night' : 'gold';
      showCenterAlert(text, tone, 1500);
    },
    [showCenterAlert]
  );

  const clearCountdownTimers = useCallback(() => {
    countdownTimersRef.current.forEach((id) => window.clearTimeout(id));
    countdownTimersRef.current = [];
  }, []);

  const startRaceCountdown = useCallback(() => {
    clearCountdownTimers();
    countdownActiveRef.current = true;
    setCountdownText('3');
    sound.playCountdownTick(false);

    const t1 = window.setTimeout(() => {
      setCountdownText('2');
      sound.playCountdownTick(false);
    }, 620);

    const t2 = window.setTimeout(() => {
      setCountdownText('1');
      sound.playCountdownTick(false);
    }, 1240);

    const t3 = window.setTimeout(() => {
      countdownActiveRef.current = false;
      setCountdownText('GO!');
      sound.playCountdownTick(true);
    }, 1860);

    const t4 = window.setTimeout(() => {
      setCountdownText(null);
    }, 2420);

    countdownTimersRef.current = [t1, t2, t3, t4];
  }, [clearCountdownTimers]);

  useEffect(() => {
    return () => {
      if (centerAlertTimerRef.current !== null) {
        window.clearTimeout(centerAlertTimerRef.current);
      }
      if (missionToastTimerRef.current !== null) {
        window.clearTimeout(missionToastTimerRef.current);
      }
      if (crashBannerTimerRef.current !== null) {
        window.clearTimeout(crashBannerTimerRef.current);
      }
      if (delayedGameOverTimerRef.current !== null) {
        window.clearTimeout(delayedGameOverTimerRef.current);
      }
      clearCountdownTimers();
    };
  }, [clearCountdownTimers]);

  const syncWeatherAudio = useCallback((weather: WeatherType, active: boolean) => {
    sound.setNightQuiet(weather === 'night');
    if (active && weather === 'rainy') {
      sound.startRainAmbience();
    } else {
      sound.stopRainAmbience();
    }
  }, []);

  // Swipe pointer state (instant mobile touch + PC mouse drag)
  const pointerSwipeRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    triggered: boolean;
  } | null>(null);

  // Mutable 60fps simulation state
  const simRef = useRef({
    running: true,
    targetLane: START_LANE as LaneIndex,
    currentLane: START_LANE as number,
    leanAngle: 0,
    jumpY: 0,
    jumpVel: 0,
    isAirborne: false,
    duckTimer: 0,
    duckHeld: false,
    duckAmount: 0,
    distance: 0,
    exactMeters: 0,
    distanceMeters: 0,
    currentKmh: START_SPEED_KMH,
    crashSlowTimer: 0,
    worldSpeed: kmhToWorldSpeed(START_SPEED_KMH),
    boostTimer: 0,
    score: 0,
    coinsCount: 0,
    hearts: 3,
    maxHearts: 3,
    petrol: 100,
    invulnTimer: 0,
    screenShake: 0,
    wheelSpin: 0,
    engineTime: 0,
    exhaustAccum: 0,
    trafficTimer: 1.5,
    coinTimer: 1.35,
    petrolTimer: 8.5,
    // Police chase state
    nextPoliceAt: POLICE_INTERVAL_METERS,
    policeActive: false,
    policeLane: START_LANE as number,
    policeGap: 1.0,
    policeCoins: 0,
    policeShortcutTimer: 0,
    policeRetreatAnim: 0,
    // Step 5 Power-Up state
    shieldTimer: 0,
    magnetTimer: 0,
    doubleCoinTimer: 0,
    nitroTimer: 0,
    hasPetrolReserve: false,
    powerUpsUsed: 0,
    // Step 8 Live Mission tracking (crash-free distance streak)
    noCrashStartMeters: 0,
    lastReportedSafeMeters: 0,
    noCrashSeconds: 0,
    singleRaceEscapes: 0,
    // Achievements live trackers (throttled per-run reporting for zero lag)
    achReportedMeters: 0,
    achPeakSpeedReported: 0,
    achPeakSafeReported: 0,
    achPeakNoCrashSecReported: 0,
    // Step 9 Weather + Day/Night + Endless 500m Random Weather state
    weather: startingWeather as WeatherType,
    pendingWeather: null as WeatherType | null,
    weatherWarnTimer: 0,
    nextWeatherAt: ENDLESS_WEATHER_INTERVAL_METERS,
    lightningFlash: 0,
    nextLightningTimer: 6.5,
    rainCoinCounter: 0,
    // Endless Mode 1000m = +1 Rare Diamond & 30s gradual speed/traffic tracker
    nextEndlessDiamondAt: 1000,
    endlessDiamondsEarned: 0,
    endlessElapsedSec: 0,
    lastEndlessTier: 0,
    // Step 10 Horn + Karachi Funny Encounters state
    hornCooldown: 0,
    biryaniTimer: 10.5,
    chaiTimer: 7.5,
    funnyPopupTimer: 18.0,
    biryaniBags: [] as BiryaniBagEntity[],
    chaiTrays: [] as ChaiWalaEntity[],
    nextShieldAt: SHIELD_INTERVAL_METERS,
    nextMagnetAt: MAGNET_INTERVAL_METERS,
    nextDoubleCoinAt: DOUBLE_COIN_FIRST_METERS,
    nextNitroAt: NITRO_FIRST_METERS,
    nextEntityId: 1,
    nextBuildingId: 0,
    buildings: [] as BuildingSpec[],
    traffic: [] as TrafficVehicle[],
    coins: [] as CoinEntity[],
    petrols: [] as PetrolEntity[],
    powerUps: [] as PowerUpEntity[],
    shortcuts: [] as ShortcutEntity[],
    particles: [] as PuffParticle[],
    floatingTexts: [] as FloatingText[],
  });

  const lastHudRef = useRef<HudSnapshot>({
    score: 0,
    coins: 0,
    hearts: 3,
    maxHearts: 3,
    distanceMeters: 0,
    petrol: 100,
    speedKmh: mode === 'endless' ? ENDLESS_START_SPEED_KMH : START_SPEED_KMH,
    speedBarPct: mode === 'endless' ? 24 : 8,
    policeActive: false,
    policeCoins: 0,
    isNight: startingWeather === 'night',
    weather: startingWeather,
    shieldSec: 0,
    magnetSec: 0,
    doubleCoinSec: 0,
    nitroSec: 0,
    powerUpsUsed: 0,
    hornCooldownPct: 0,
    hornCooldownSec: 0,
    activeLane: START_LANE,
    endlessDiamonds: 0,
  });

  const spawnBurst = useCallback(
    (x: number, y: number, count: number, color: string, spreadX = 65) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        sim.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * spreadX,
          vy: -25 - Math.random() * 65,
          radius: 4 + Math.random() * 5.5,
          alpha: 0.85,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.22,
          color,
        });
      }
    },
    []
  );

  const spawnFloatText = useCallback((x: number, y: number, text: string, color: string) => {
    simRef.current.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 0.9,
    });
  }, []);

  const dismissSwipeHint = useCallback(() => {
    setShowSwipeHint((prev) => {
      if (prev) {
        markSwipeHintSeen();
      }
      return false;
    });
  }, []);

  const resetRun = useCallback(() => {
    const sim = simRef.current;
    const cfg = getLevelConfig(levelId);
    const bk = getBikeConfig(bikeId);
    const runWeather: WeatherType =
      mode === 'level' && cfg.isNight ? 'night' : initialWeatherRef.current;
    const initialTheme: LevelTheme =
      mode === 'endless'
        ? 'saddar'
        : cfg.theme === 'night' && runWeather !== 'night'
          ? 'saddar'
          : cfg.theme;

    pausedRef.current = false;
    setIsPaused(false);
    setMissionsOpen(false);
    setCenterAlert(null);
    setMissionToast(null);
    setCrashBannerVisible(false);
    if (delayedGameOverTimerRef.current !== null) {
      window.clearTimeout(delayedGameOverTimerRef.current);
      delayedGameOverTimerRef.current = null;
    }
    setGameOverSubModal(null);
    setShareToast(false);

    sim.running = true;
    sim.weather = runWeather;
    sim.pendingWeather = null;
    sim.weatherWarnTimer = 0;
    sim.nextWeatherAt = ENDLESS_WEATHER_INTERVAL_METERS;
    sim.lightningFlash = 0;
    sim.nextLightningTimer = 5.5 + Math.random() * 4.5;
    sim.rainCoinCounter = 0;
    sim.nextEndlessDiamondAt = 1000;
    sim.endlessDiamondsEarned = 0;
    sim.endlessElapsedSec = 0;
    sim.lastEndlessTier = 0;
    sim.hornCooldown = 0;
    sim.biryaniTimer = 9.5 + Math.random() * 3.5;
    sim.chaiTimer = 6.5 + Math.random() * 3.0;
    sim.funnyPopupTimer = 17 + Math.random() * 6;
    sim.biryaniBags = [];
    sim.chaiTrays = [];
    sim.targetLane = START_LANE;
    sim.currentLane = START_LANE;
    sim.leanAngle = 0;
    sim.jumpY = 0;
    sim.jumpVel = 0;
    sim.isAirborne = false;
    sim.duckTimer = 0;
    sim.duckHeld = false;
    sim.duckAmount = 0;
    sim.distance = 0;
    sim.exactMeters = 0;
    sim.distanceMeters = 0;
    sim.currentKmh =
      mode === 'endless'
        ? ENDLESS_START_SPEED_KMH
        : runWeather === 'rainy'
          ? Math.round(START_SPEED_KMH * 0.9)
          : START_SPEED_KMH;
    sim.crashSlowTimer = 0;
    sim.worldSpeed =
      mode === 'endless'
        ? kmhToEndlessWorldSpeed(sim.currentKmh)
        : kmhToWorldSpeed(sim.currentKmh);
    sim.boostTimer = 0;
    sim.score = 0;
    sim.coinsCount = 0;
    const startBonuses = onConsumeStartBonusesRef.current?.();
    const startMaxHearts = startBonuses?.extraHeart ? 4 : 3;
    sim.hearts = startMaxHearts;
    sim.maxHearts = startMaxHearts;
    sim.petrol = 100;
    sim.invulnTimer = 0;
    sim.screenShake = 0;
    sim.wheelSpin = 0;
    sim.trafficTimer = mode === 'endless' ? 2.35 : 1.65;
    sim.coinTimer = 1.3;
    sim.petrolTimer = 8.5;
    sim.nextPoliceAt = POLICE_INTERVAL_METERS;
    sim.policeActive = false;
    sim.policeLane = START_LANE;
    sim.policeGap = 1.0;
    sim.policeCoins = 0;
    sim.policeShortcutTimer = 0;
    sim.policeRetreatAnim = 0;
    const startShield = startBonuses?.shield ? SHIELD_DURATION : 0;
    const startMagnet = startBonuses?.magnet ? MAGNET_DURATION : 0;
    const startNitro = startBonuses?.nitro ? NITRO_DURATION : 0;
    const startPetrolReserve = Boolean(startBonuses?.petrolFull);
    const initialPowerUpsUsed =
      (startShield > 0 ? 1 : 0) + (startMagnet > 0 ? 1 : 0) + (startNitro > 0 ? 1 : 0);

    sim.shieldTimer = startShield;
    sim.magnetTimer = startMagnet;
    sim.doubleCoinTimer = 0;
    sim.nitroTimer = startNitro;
    sim.hasPetrolReserve = startPetrolReserve;
    sim.powerUpsUsed = initialPowerUpsUsed;
    const savedSafeMission = dailyMissionsRef.current.find((m) => m.metric === 'no_crash_meters');
    sim.noCrashStartMeters = 0;
    sim.lastReportedSafeMeters = savedSafeMission?.progress ?? 0;
    sim.noCrashSeconds = 0;
    sim.singleRaceEscapes = 0;
    sim.achReportedMeters = 0;
    sim.achPeakSpeedReported = 0;
    sim.achPeakSafeReported = 0;
    sim.achPeakNoCrashSecReported = 0;
    onAchievementProgressRef.current?.({
      addGamesPlayed: 1,
      addNightRaces: runWeather === 'night' ? 1 : 0,
    });
    sim.nextShieldAt = SHIELD_INTERVAL_METERS;
    sim.nextMagnetAt = MAGNET_INTERVAL_METERS;
    sim.nextDoubleCoinAt = DOUBLE_COIN_FIRST_METERS;
    sim.nextNitroAt = NITRO_FIRST_METERS;
    sim.traffic = [];
    sim.coins = [];
    sim.petrols = [];
    sim.powerUps = [];
    sim.shortcuts = [];
    sim.particles = [];
    sim.floatingTexts = [];

    sim.buildings = [];
    sim.nextBuildingId = 0;
    const spacing = 2.65;
    for (let z = Z_FAR; z >= Z_NEAR; z -= spacing) {
      sim.buildings.push(createBuilding(sim.nextBuildingId++, -1, z, initialTheme));
      sim.buildings.push(createBuilding(sim.nextBuildingId++, 1, z - 0.48, initialTheme));
    }

    const freshHud: HudSnapshot = {
      score: 0,
      coins: 0,
      hearts: startMaxHearts,
      maxHearts: startMaxHearts,
      distanceMeters: 0,
      petrol: 100,
      speedKmh: Math.round(sim.currentKmh),
      speedBarPct: 8,
      policeActive: false,
      policeCoins: 0,
      isNight: runWeather === 'night',
      weather: runWeather,
      shieldSec: Math.ceil(startShield),
      magnetSec: Math.ceil(startMagnet),
      doubleCoinSec: 0,
      nitroSec: Math.ceil(startNitro),
      powerUpsUsed: initialPowerUpsUsed,
      hornCooldownPct: 0,
      hornCooldownSec: 0,
      activeLane: START_LANE,
      endlessDiamonds: 0,
    };
    lastHudRef.current = freshHud;
    setHud(freshHud);
    setGameOverReason(null);
    setLevelCompleted(false);
    setIsNewBest(false);
    sound.stopSiren();
    syncWeatherAudio(runWeather, true);
    sound.startEngine(bk.engineProfile);
    startRaceCountdown();
  }, [levelId, bikeId, mode, syncWeatherAudio, startRaceCountdown]);

  useEffect(() => {
    resetRun();
    return () => {
      sound.stopAllLoops();
    };
  }, [resetRun]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running) return;
    const nextPaused = !pausedRef.current;
    pausedRef.current = nextPaused;
    setIsPaused(nextPaused);
    sound.playTap();
    if (nextPaused) {
      sound.stopAllLoops();
    } else {
      syncWeatherAudio(sim.weather, true);
      sound.startEngine(getBikeConfig(bikeId).engineProfile);
      if (sim.policeActive) {
        sound.startSiren();
      }
    }
  }, [bikeId, syncWeatherAudio]);

  const openInGameMissions = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running) return;
    sound.playTap();
    pausedRef.current = true;
    setMissionsOpen(true);
    sound.stopAllLoops();
  }, []);

  const closeInGameMissions = useCallback(() => {
    const sim = simRef.current;
    setMissionsOpen(false);
    if (!isPaused && sim.running) {
      pausedRef.current = false;
      syncWeatherAudio(sim.weather, true);
      sound.startEngine(getBikeConfig(bikeId).engineProfile);
      if (sim.policeActive) {
        sound.startSiren();
      }
    }
  }, [bikeId, isPaused, syncWeatherAudio]);

  const handleChangeWeatherInGame = useCallback(
    (nextWeather: WeatherType) => {
      const sim = simRef.current;
      sim.weather = nextWeather;
      sim.pendingWeather = null;
      sim.weatherWarnTimer = 0;
      sim.lightningFlash = 0;
      onWeatherChangeRef.current?.(nextWeather);
      sound.playWeatherAlert();
      syncWeatherAudio(nextWeather, sim.running && !pausedRef.current);
      const updatedHud: HudSnapshot = {
        ...lastHudRef.current,
        weather: nextWeather,
        isNight: nextWeather === 'night',
      };
      lastHudRef.current = updatedHud;
      setHud(updatedHud);
      triggerWeatherBanner(getWeatherBannerLabel(nextWeather), nextWeather);
    },
    [syncWeatherAudio, triggerWeatherBanner]
  );

  const triggerHorn = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running || pausedRef.current || countdownActiveRef.current) return;
    if (sim.hornCooldown > 0) return;

    const bk = getBikeConfig(bikeId);
    sim.hornCooldown = HORN_COOLDOWN_SEC;
    sim.screenShake = Math.max(sim.screenShake, 0.09);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(45);
    }
    sound.startEngine(bk.engineProfile);
    sound.playCustomHorn(bikeCustomRef.current?.hornSound ?? 'normal', bk.engineProfile);

    // Push oncoming traffic ahead cleanly to the side for 1 second!
    let rickshawHonked = false;
    for (const v of sim.traffic) {
      if (!v.knockedDir && v.z > BIKE_Z - 0.15 && v.z < BIKE_Z + 14.5) {
        v.hornDodgeTimer = HORN_DODGE_DURATION;
        v.honked = true;
        if (v.lane === 0) {
          v.hornDodgeDir = -1;
        } else if (v.lane === 3) {
          v.hornDodgeDir = 1;
        } else if (v.lane < sim.currentLane) {
          v.hornDodgeDir = -1;
        } else if (v.lane > sim.currentLane) {
          v.hornDodgeDir = 1;
        } else {
          v.hornDodgeDir = v.lane <= 1 ? -1 : 1;
        }
        if (v.type === 'rickshaw') {
          rickshawHonked = true;
        }
      }
    }

    showCenterAlert(
      rickshawHonked
        ? 'BEEP BEEP! Make Way!'
        : 'BEEP BEEP! Clear the Lane!',
      'orange',
      1000
    );

    const updatedHud: HudSnapshot = {
      ...lastHudRef.current,
      hornCooldownPct: 100,
      hornCooldownSec: Math.ceil(HORN_COOLDOWN_SEC),
    };
    lastHudRef.current = updatedHud;
    setHud(updatedHud);
  }, [bikeId, showCenterAlert]);

  const moveLeft = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running || pausedRef.current || countdownActiveRef.current) return;
    dismissSwipeHint();
    sound.startEngine(getBikeConfig(bikeId).engineProfile);
    if (sim.weather === 'rainy') sound.startRainAmbience();
    if (sim.targetLane > 0) {
      const nextLane = (sim.targetLane - 1) as LaneIndex;
      sim.targetLane = nextLane;
      sound.playLaneShift(-1);
      if (lastHudRef.current.activeLane !== nextLane) {
        const updatedHud: HudSnapshot = { ...lastHudRef.current, activeLane: nextLane };
        lastHudRef.current = updatedHud;
        setHud(updatedHud);
      }
    }
  }, [bikeId, dismissSwipeHint]);

  const moveRight = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running || pausedRef.current || countdownActiveRef.current) return;
    dismissSwipeHint();
    sound.startEngine(getBikeConfig(bikeId).engineProfile);
    if (sim.weather === 'rainy') sound.startRainAmbience();
    if (sim.targetLane < 3) {
      const nextLane = (sim.targetLane + 1) as LaneIndex;
      sim.targetLane = nextLane;
      sound.playLaneShift(1);
      if (lastHudRef.current.activeLane !== nextLane) {
        const updatedHud: HudSnapshot = { ...lastHudRef.current, activeLane: nextLane };
        lastHudRef.current = updatedHud;
        setHud(updatedHud);
      }
    }
  }, [bikeId, dismissSwipeHint]);

  const triggerJump = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running || pausedRef.current || countdownActiveRef.current) return;
    dismissSwipeHint();
    sound.startEngine(getBikeConfig(bikeId).engineProfile);
    if (sim.weather === 'rainy') sound.startRainAmbience();
    if (!sim.isAirborne) {
      sim.isAirborne = true;
      sim.jumpVel = JUMP_VELOCITY;
      sim.duckTimer = 0;
      sim.duckHeld = false;
      sound.playJump();
    }
  }, [bikeId, dismissSwipeHint]);

  const triggerDownStart = useCallback(() => {
    const sim = simRef.current;
    if (!sim.running || pausedRef.current || countdownActiveRef.current) return;
    dismissSwipeHint();
    sound.startEngine(getBikeConfig(bikeId).engineProfile);
    if (sim.weather === 'rainy') sound.startRainAmbience();
    sim.duckHeld = true;
    if (sim.isAirborne) {
      sim.jumpVel = Math.min(sim.jumpVel, FAST_FALL_VELOCITY);
      sim.duckTimer = 0.35;
      sound.playDuck();
    } else {
      sim.duckTimer = 0.6;
      sound.playDuck();
    }
  }, [bikeId, dismissSwipeHint]);

  const triggerDownEnd = useCallback(() => {
    simRef.current.duckHeld = false;
  }, []);

  // Zero-delay Pointer Swipe Controls (Mobile Touch + PC Mouse Drag)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!simRef.current.running || pausedRef.current) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) return;

    sound.startEngine(bike.engineProfile);
    if (simRef.current.weather === 'rainy') {
      sound.startRainAmbience();
    }
    pointerSwipeRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      triggered: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const swipe = pointerSwipeRef.current;
    if (
      !swipe ||
      !swipe.active ||
      swipe.triggered ||
      swipe.pointerId !== e.pointerId ||
      pausedRef.current
    ) {
      return;
    }

    const dx = e.clientX - swipe.startX;
    const dy = e.clientY - swipe.startY;
    const threshold = 24; // Ultra-snappy immediate swipe trigger

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    swipe.triggered = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) moveLeft();
      else moveRight();
    } else {
      if (dy < 0) triggerJump();
      else triggerDownStart();
    }
  };

  const handlePointerEnd = () => {
    if (pointerSwipeRef.current) {
      pointerSwipeRef.current.active = false;
      pointerSwipeRef.current = null;
    }
    triggerDownEnd();
  };

  // Keyboard arrows / WASD also supported smoothly on PC (P / Escape toggles Pause menu)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLeft();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveRight();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        triggerDownStart();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        triggerHorn();
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (simRef.current.running) {
          e.preventDefault();
          togglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        triggerDownEnd();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [moveLeft, moveRight, triggerJump, triggerDownStart, triggerDownEnd, triggerHorn, togglePause]);

  // Main 60fps Canvas Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = getLevelConfig(levelId);
    const bk = getBikeConfig(bikeId);

    const flushSafeDistanceMission = () => {
      const sim = simRef.current;
      const currentSafe = Math.max(0, sim.distanceMeters - sim.noCrashStartMeters);
      if (currentSafe > sim.lastReportedSafeMeters) {
        sim.lastReportedSafeMeters = currentSafe;
        onMissionProgressRef.current?.({ noCrashMeters: currentSafe });
      }
      const remainingMeters = Math.max(0, sim.distanceMeters - sim.achReportedMeters);
      const safeSecsNow = Math.floor(sim.noCrashSeconds);
      if (
        remainingMeters > 0 ||
        currentSafe > sim.achPeakSafeReported ||
        safeSecsNow > sim.achPeakNoCrashSecReported ||
        sim.distanceMeters > 0
      ) {
        sim.achReportedMeters = sim.distanceMeters;
        sim.achPeakSafeReported = Math.max(sim.achPeakSafeReported, currentSafe);
        sim.achPeakNoCrashSecReported = Math.max(sim.achPeakNoCrashSecReported, safeSecsNow);
        onAchievementProgressRef.current?.({
          addMeters: remainingMeters,
          singleRaceMeters: sim.distanceMeters,
          noPetrolMeters: sim.petrol > 0 ? sim.distanceMeters : 0,
          noCrashMeters: currentSafe,
          noCrashSeconds: safeSecsNow,
          singleRaceEscapes: sim.singleRaceEscapes,
          maxSpeedKmh: Math.round(sim.currentKmh),
        });
      }
    };

    const triggerGameOver = (reason: 'crash' | 'petrol' | 'police', delayMs = 0) => {
      const sim = simRef.current;
      sim.running = false;
      sound.stopAllLoops();
      flushSafeDistanceMission();
      const beatBest =
        mode === 'endless'
          ? sim.distanceMeters > bestEndlessDistanceRef.current && sim.distanceMeters > 0
          : sim.score > highScoreRef.current && sim.score > 0;
      setIsNewBest(beatBest);
      onScoreUpdate(sim.score);
      if (mode === 'endless' && sim.distanceMeters > 0) {
        onEndlessDistanceUpdateRef.current?.(sim.distanceMeters);
      }
      if (sim.coinsCount > 0) {
        onCoinsEarnedRef.current?.(sim.coinsCount);
      }
      onRunFinishedRef.current?.(sim.score, false);
      if (delayMs > 0) {
        if (delayedGameOverTimerRef.current !== null) {
          window.clearTimeout(delayedGameOverTimerRef.current);
        }
        delayedGameOverTimerRef.current = window.setTimeout(() => {
          delayedGameOverTimerRef.current = null;
          setGameOverReason(reason);
        }, delayMs);
      } else {
        setGameOverReason(reason);
      }
    };

    const triggerLevelWin = () => {
      const sim = simRef.current;
      sim.running = false;
      sim.policeActive = false;
      sound.stopAllLoops();
      sound.playLevelComplete();
      flushSafeDistanceMission();
      const beatBest = sim.score > highScoreRef.current && sim.score > 0;
      setIsNewBest(beatBest);
      onScoreUpdate(sim.score);
      if (sim.coinsCount > 0) {
        onCoinsEarnedRef.current?.(sim.coinsCount);
      }
      onRunFinishedRef.current?.(sim.score, true);
      onLevelComplete(cfg.id, sim.score);
      setLevelCompleted(true);
    };

    const getOpenLanesAtHorizon = (minClearZ: number): LaneIndex[] => {
      const sim = simRef.current;
      return ALL_LANES.filter(
        (lane) => !sim.traffic.some((v) => v.lane === lane && v.z > minClearZ)
      );
    };

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Active visual theme + Step 9 Weather (Sunny / Rainy / Night)
      const baseTheme: LevelTheme =
        mode === 'endless'
          ? ENDLESS_THEMES[Math.floor(sim.distanceMeters / 1000) % ENDLESS_THEMES.length]
          : cfg.theme;
      let activeWeather: WeatherType = sim.weather;
      const activeTheme: LevelTheme =
        baseTheme === 'night' && activeWeather !== 'night' ? 'saddar' : baseTheme;
      let activeIsNight = activeWeather === 'night';

      const horizonY = h * 0.33;
      const roadBottomHalfW = Math.min(w * 0.63, h * 0.62);
      const cx = w * 0.5;

      const projectZ = (z: number) => {
        const clampedZ = Math.max(0.55, Math.min(Z_FAR + 6, z));
        const p = (1 / clampedZ - 1 / Z_FAR) / (1 / Z_NEAR - 1 / Z_FAR);
        const y = horizonY + (h - horizonY) * p;
        const rawScale = Math.max(0.045, (p + ROAD_PERSP_K) / (1 + ROAD_PERSP_K));
        const roadHalf = roadBottomHalfW * rawScale;
        return { p, y, roadHalf, rawScale };
      };

      // Bike sits 30% bigger and bolder in lower-center of screen with clear forward sightline
      const bikeGroundY = horizonY + (h - horizonY) * BIKE_P;
      const bikeRoadHalf = roadBottomHalfW * BIKE_REF_SCALE;
      const bikeScale = Math.max(1.12, Math.min(w / 280, h / 520, 1.72));
      const bikeScreenX = cx + laneToRoadU(sim.currentLane) * bikeRoadHalf;

      // --- UPDATE SIMULATION (paused cleanly when Pause Menu or 3-2-1 Countdown is active!) ---
      if (sim.running && !pausedRef.current && countdownActiveRef.current) {
        // Gentle idle engine rumble & living sky/weather during 3, 2, 1 countdown!
        sim.engineTime += dt;
      } else if (sim.running && !pausedRef.current) {
        sim.engineTime += dt;
        sim.noCrashSeconds += dt;

        // Step 10: Horn 3-second cooldown tick
        if (sim.hornCooldown > 0) {
          sim.hornCooldown = Math.max(0, sim.hornCooldown - dt);
        }

        // Step 10: Occasional funny Karachi commentary (uses single top-center slot)
        sim.funnyPopupTimer -= dt;
        if (sim.funnyPopupTimer <= 0) {
          sim.funnyPopupTimer = 21 + Math.random() * 8;
          const line =
            KARACHI_FUNNY_POPUPS[Math.floor(Math.random() * KARACHI_FUNNY_POPUPS.length)];
          showCenterAlert(line, 'gold', 1500);
          sound.playFunnyCallout();
        }

        // Step 9: Rainy lightning flash + thunder rumble timer
        if (sim.lightningFlash > 0) {
          sim.lightningFlash = Math.max(0, sim.lightningFlash - dt * 2.4);
        }
        if (activeWeather === 'rainy') {
          sim.nextLightningTimer -= dt;
          if (sim.nextLightningTimer <= 0) {
            sim.lightningFlash = 1.0;
            sim.nextLightningTimer = 6.5 + Math.random() * 6.0;
            sound.playThunderRumble();
          }
        }

        // Step 9: Random Weather in Endless Mode every 500m (5s advance warning!)
        if (mode === 'endless') {
          const metersPerSec = Math.max(8, (sim.currentKmh / 3.6) * 1.15);
          const leadMeters = Math.max(45, metersPerSec * WEATHER_WARN_SECONDS);
          if (!sim.pendingWeather && sim.distanceMeters >= sim.nextWeatherAt - leadMeters) {
            const choices = WEATHER_OPTIONS.filter((opt) => opt !== sim.weather);
            sim.pendingWeather = choices[Math.floor(Math.random() * choices.length)];
            sim.weatherWarnTimer = WEATHER_WARN_SECONDS;
            showCenterAlert('Weather Is Changing...', 'sky', 1500);
            sound.playWeatherAlert();
          } else if (sim.pendingWeather) {
            sim.weatherWarnTimer -= dt;
            if (sim.weatherWarnTimer <= 0) {
              const nextW = sim.pendingWeather;
              sim.weather = nextW;
              sim.pendingWeather = null;
              sim.weatherWarnTimer = 0;
              sim.nextWeatherAt += ENDLESS_WEATHER_INTERVAL_METERS;
              sim.lightningFlash = nextW === 'rainy' ? 0.8 : 0;
              activeWeather = nextW;
              activeIsNight = nextW === 'night';
              triggerWeatherBanner(getWeatherBannerLabel(nextW), nextW);
              syncWeatherAudio(nextW, true);
              sound.playWeatherAlert();
            }
          }
        }

        // Update active Power-Up timers
        if (sim.shieldTimer > 0) {
          sim.shieldTimer = Math.max(0, sim.shieldTimer - dt);
        }
        if (sim.magnetTimer > 0) {
          sim.magnetTimer = Math.max(0, sim.magnetTimer - dt);
        }
        if (sim.doubleCoinTimer > 0) {
          sim.doubleCoinTimer = Math.max(0, sim.doubleCoinTimer - dt);
        }
        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
        }

        // REAL BIKE STAT PHYSICS + ENDLESS MODE GRADUAL 30s SPEED CURVE
        const powerNorm = Math.max(0, Math.min(1, (bk.powerStat - 20) / 310));
        const handlingNorm = Math.max(0, Math.min(1, (bk.handlingStat - 35) / 285));
        const brakingNorm = Math.max(0, Math.min(1, (bk.brakingStat - 25) / 305));

        if (sim.crashSlowTimer > 0) {
          sim.crashSlowTimer = Math.max(0, sim.crashSlowTimer - dt);
        }
        if (sim.boostTimer > 0) {
          sim.boostTimer = Math.max(0, sim.boostTimer - dt);
        }

        const isNitro = sim.nitroTimer > 0;
        const isActivelyBraking = !sim.isAirborne && sim.duckHeld && !isNitro;
        const frameScale = dt * 60;
        const rainSpeedMult = activeWeather === 'rainy' ? 0.9 : 1.0;

        let maxSpeedKmh: number;
        let weatherStartKmh: number;

        if (mode === 'endless') {
          // Endless Mode: Starts at 60 KM/H, climbs smoothly every 30 seconds:
          // 1 min = 100 KM/H, 2 min = 150 KM/H, 3 min = 200+ KM/H!
          sim.endlessElapsedSec += dt;
          const currentTier = Math.floor(sim.endlessElapsedSec / 30);
          if (currentTier > sim.lastEndlessTier && currentTier <= 6) {
            sim.lastEndlessTier = currentTier;
            const tierSpeed = Math.round(getEndlessTargetKmh(currentTier * 30));
            showCenterAlert(
              tierSpeed >= 200
                ? '🔥 200+ KM/H · FULL KARACHI RUSH!'
                : `⚡ SPEED ${tierSpeed} KM/H · HEAVY TRAFFIC AHEAD!`,
              tierSpeed >= 200 ? 'orange' : 'gold',
              1600
            );
          }

          const timedTargetKmh = getEndlessTargetKmh(sim.endlessElapsedSec);
          const bikeBonusKmh = powerNorm * 12;
          maxSpeedKmh = Math.min(260, timedTargetKmh + bikeBonusKmh);
          weatherStartKmh = ENDLESS_START_SPEED_KMH;
          const boostBonusKmh = sim.boostTimer > 0 ? 15 : 0;
          const brakeTargetKmh = Math.max(42, timedTargetKmh * 0.7);
          const nitroCapKmh = Math.max(NITRO_SPEED_KMH + 35, maxSpeedKmh + 35);

          const targetKmh = isNitro
            ? nitroCapKmh
            : sim.crashSlowTimer > 0
              ? ENDLESS_START_SPEED_KMH
              : isActivelyBraking
                ? brakeTargetKmh
                : Math.min(260, timedTargetKmh + boostBonusKmh);

          const accelStep = isNitro ? 2.8 * frameScale : 0.18 * frameScale;
          const brakeDecelStep = isActivelyBraking
            ? (0.7 + brakingNorm * 2.0) * frameScale
            : 0.45 * frameScale;

          if (sim.currentKmh < targetKmh) {
            sim.currentKmh = Math.min(targetKmh, sim.currentKmh + accelStep);
          } else if (sim.currentKmh > targetKmh) {
            sim.currentKmh = Math.max(targetKmh, sim.currentKmh - brakeDecelStep);
          }

          sim.worldSpeed = kmhToEndlessWorldSpeed(sim.currentKmh);
        } else {
          const baseModeCapKmh = Math.round(cfg.maxSpeedKmh * (0.86 + powerNorm * 0.62));
          maxSpeedKmh = baseModeCapKmh * rainSpeedMult;
          weatherStartKmh = (START_SPEED_KMH + powerNorm * 14) * rainSpeedMult;

          const kmhPer100mForBike = KMH_PER_100M * (0.85 + powerNorm * 1.45);
          const distanceTargetKmh = Math.min(
            maxSpeedKmh,
            weatherStartKmh + (sim.exactMeters / 100) * kmhPer100mForBike * rainSpeedMult
          );
          const boostBonusKmh = sim.boostTimer > 0 ? 12 + powerNorm * 14 : 0;
          const brakeTargetKmh = Math.max(24, weatherStartKmh * 0.85);
          const nitroCapKmh = Math.max(NITRO_SPEED_KMH, maxSpeedKmh + 32);

          const targetKmh = isNitro
            ? nitroCapKmh
            : sim.crashSlowTimer > 0
              ? weatherStartKmh
              : isActivelyBraking
                ? brakeTargetKmh
                : Math.min(maxSpeedKmh, distanceTargetKmh + boostBonusKmh);

          // Smooth acceleration scaled by POWER & braking scaled by BRAKING
          const powerAccelMult = 0.72 + powerNorm * 1.55;
          const accelStep = isNitro
            ? (3.2 + powerNorm * 1.8) * frameScale
            : ACCEL_KMH_PER_FRAME * powerAccelMult * frameScale;
          const brakeDecelStep = isActivelyBraking
            ? (0.55 + brakingNorm * 2.15) * frameScale
            : sim.currentKmh > maxSpeedKmh + 4
              ? (1.2 + brakingNorm * 1.4) * frameScale
              : ACCEL_KMH_PER_FRAME * (2.0 + brakingNorm * 2.5) * frameScale;
          if (sim.currentKmh < targetKmh) {
            sim.currentKmh = Math.min(targetKmh, sim.currentKmh + accelStep);
          } else if (sim.currentKmh > targetKmh) {
            sim.currentKmh = Math.max(targetKmh, sim.currentKmh - brakeDecelStep);
          }

          sim.worldSpeed = kmhToWorldSpeed(sim.currentKmh);
        }

        const prevDistMeters = sim.distanceMeters;
        sim.distance += sim.worldSpeed * dt;
        sim.exactMeters += (sim.currentKmh / 3.6) * 1.15 * dt;
        sim.distanceMeters = Math.floor(sim.exactMeters);
        sim.wheelSpin += sim.worldSpeed * dt;

        // Endless Mode: Smooth continuous distance score accrual (+1 pt per meter, +30% at Night!)
        if (mode === 'endless' && sim.distanceMeters > prevDistMeters) {
          const dMeters = sim.distanceMeters - prevDistMeters;
          sim.score += activeWeather === 'night' ? Math.round(dMeters * 1.3) : dMeters;
        }

        // Endless Mode Reward: Every 1,000 meters awards +1 Rare Diamond!
        if (mode === 'endless' && sim.distanceMeters >= sim.nextEndlessDiamondAt) {
          sim.nextEndlessDiamondAt += 1000;
          sim.endlessDiamondsEarned += 1;
          onEndlessDiamondEarnedRef.current?.(1);
          sound.playRewardCelebration();
          spawnBurst(bikeScreenX, bikeGroundY - 46 * bikeScale, 16, '#38BDF8', 140);
          spawnFloatText(bikeScreenX, bikeGroundY - 108 * bikeScale, '+1 DIAMOND 💎', '#38BDF8');
          showCenterAlert('💎 +1 DIAMOND', 'sky', 1800);
        }

        // Live Step 8 Safe-Distance Mission reporting (every 10m or right on completion for zero lag)
        const currentSafeRun = Math.max(0, sim.distanceMeters - sim.noCrashStartMeters);
        const safeMission = dailyMissionsRef.current.find((m) => m.metric === 'no_crash_meters');
        const safeTarget = safeMission?.target ?? 1000;
        const justFinishedSafe =
          currentSafeRun >= safeTarget && sim.lastReportedSafeMeters < safeTarget;
        if (
          currentSafeRun > sim.lastReportedSafeMeters &&
          (currentSafeRun - sim.lastReportedSafeMeters >= 10 || justFinishedSafe)
        ) {
          const prevMilestone = Math.floor(sim.lastReportedSafeMeters / 250);
          sim.lastReportedSafeMeters = currentSafeRun;
          onMissionProgressRef.current?.({ noCrashMeters: currentSafeRun });
          if (justFinishedSafe) {
            sound.playMissionComplete();
            showCenterAlert('MISSION COMPLETE! 🎉', 'green', 1500);
            showMissionToast(`Safe Run: ${safeTarget}/${safeTarget}m ✓`, true);
          } else if (
            safeMission &&
            !safeMission.completed &&
            Math.floor(currentSafeRun / 250) > prevMilestone
          ) {
            showMissionToast(`Safe Run: ${currentSafeRun}/${safeTarget}m`);
          }
        }

        // Live Achievement distance/speed/no-crash reporting (batched every 25m or every 10s crash-free for zero lag)
        const roundedSpeedNow = Math.round(sim.currentKmh);
        const metersDeltaAch = sim.distanceMeters - sim.achReportedMeters;
        const safeSecsNow = Math.floor(sim.noCrashSeconds);
        const hit120Now = roundedSpeedNow >= 120 && sim.achPeakSpeedReported < 120;
        const speedJump = roundedSpeedNow - sim.achPeakSpeedReported >= 10;
        const safeSecJump = safeSecsNow - sim.achPeakNoCrashSecReported >= 10;
        if (metersDeltaAch >= 25 || hit120Now || speedJump || safeSecJump) {
          sim.achReportedMeters = sim.distanceMeters;
          sim.achPeakSpeedReported = Math.max(sim.achPeakSpeedReported, roundedSpeedNow);
          sim.achPeakSafeReported = Math.max(sim.achPeakSafeReported, currentSafeRun);
          sim.achPeakNoCrashSecReported = Math.max(sim.achPeakNoCrashSecReported, safeSecsNow);
          onAchievementProgressRef.current?.({
            addMeters: Math.max(0, metersDeltaAch),
            singleRaceMeters: sim.distanceMeters,
            maxSpeedKmh: roundedSpeedNow,
            noPetrolMeters: sim.petrol > 0 ? sim.distanceMeters : 0,
            noCrashMeters: currentSafeRun,
            noCrashSeconds: safeSecsNow,
          });
        }

        // Update bike's signature engine sound + speed-reactive wind sound (quieter at Night!)
        sound.updateEngine(sim.currentKmh, sim.isAirborne, sim.boostTimer > 0 || isNitro);

        const speedRatio = Math.max(
          0,
          Math.min(
            1,
            (sim.currentKmh - weatherStartKmh) / Math.max(1, maxSpeedKmh - weatherStartKmh)
          )
        );
        const currentSpeedBarPct = Math.round((8 + speedRatio * 92) * 2) / 2;

        // Check Level Completion (only in Level Mode; Endless Mode runs forever!)
        if (mode === 'level' && sim.distanceMeters >= cfg.targetMeters) {
          sim.distanceMeters = cfg.targetMeters;
          const finalHud: HudSnapshot = {
            score: sim.score,
            coins: sim.coinsCount,
            hearts: sim.hearts,
            maxHearts: sim.maxHearts,
            distanceMeters: cfg.targetMeters,
            petrol: Math.ceil(sim.petrol),
            speedKmh: Math.round(sim.currentKmh),
            speedBarPct: currentSpeedBarPct,
            policeActive: false,
            policeCoins: 0,
            isNight: activeIsNight,
            weather: activeWeather,
            shieldSec: Math.ceil(sim.shieldTimer),
            magnetSec: Math.ceil(sim.magnetTimer),
            doubleCoinSec: Math.ceil(sim.doubleCoinTimer),
            nitroSec: Math.ceil(sim.nitroTimer),
            powerUpsUsed: sim.powerUpsUsed,
            hornCooldownPct: 0,
            hornCooldownSec: 0,
            activeLane: sim.targetLane,
            endlessDiamonds: sim.endlessDiamondsEarned,
          };
          lastHudRef.current = finalHud;
          setHud(finalHud);
          triggerLevelWin();
        }

        // Smooth 4-lane switching (0..3) scaled by bike HANDLING stat, clamped strictly inside road!
        const laneDiff = sim.targetLane - sim.currentLane;
        const prevLane = sim.currentLane;
        const baseLaneResp = activeWeather === 'rainy' ? 7.8 : 11.2;
        const laneResponsiveness =
          baseLaneResp + handlingNorm * (activeWeather === 'rainy' ? 7.6 : 12.8);
        sim.currentLane += laneDiff * Math.min(1, dt * laneResponsiveness);
        if (Math.abs(laneDiff) < 0.002) {
          sim.currentLane = sim.targetLane;
        }
        sim.currentLane = Math.max(0, Math.min(3, sim.currentLane));
        const laneVelocity = (sim.currentLane - prevLane) / Math.max(dt, 0.001);
        const leanFactor = activeWeather === 'rainy' ? 0.082 : 0.068;
        const targetLean = Math.max(-0.44, Math.min(0.44, laneVelocity * leanFactor));
        sim.leanAngle += (targetLean - sim.leanAngle) * Math.min(1, dt * (activeWeather === 'rainy' ? 11 : 15));

        // Jump physics
        if (sim.isAirborne) {
          sim.jumpY += sim.jumpVel * dt;
          sim.jumpVel -= GRAVITY * dt;
          if (sim.jumpY <= 0) {
            sim.jumpY = 0;
            sim.jumpVel = 0;
            sim.isAirborne = false;
            sound.playLand();
            spawnBurst(bikeScreenX, bikeGroundY, 6, 'rgba(241, 245, 249, 0.85)', 85);
          }
        }

        // Duck / Active Brake animation
        if (sim.duckTimer > 0) {
          sim.duckTimer = Math.max(0, sim.duckTimer - dt);
        }
        const wantsDuck = !sim.isAirborne && (sim.duckHeld || sim.duckTimer > 0);
        sim.duckAmount += ((wantsDuck ? 1 : 0) - sim.duckAmount) * Math.min(1, dt * 16);

        if (sim.invulnTimer > 0) {
          sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        }
        if (sim.screenShake > 0) {
          sim.screenShake = Math.max(0, sim.screenShake - dt);
        }

        // Petrol drain (Active in both Level Mode and Endless Mode — Endless ends on 0 fuel or 3 hits)
        const bikePetrolDrainRate = PETROL_DRAIN_PER_SEC * (0.78 + powerNorm * 0.68);
        sim.petrol = Math.max(0, sim.petrol - bikePetrolDrainRate * dt);
        if (sim.petrol <= 22 && sim.hasPetrolReserve && sim.running) {
          sim.hasPetrolReserve = false;
          sim.petrol = 100;
          sound.playPetrolRefill();
          spawnBurst(bikeScreenX, bikeGroundY - 30 * bikeScale, 12, '#10B981', 110);
          spawnFloatText(bikeScreenX, bikeGroundY - 105 * bikeScale, 'PETROL FULL!', '#10B981');
        }
        if (sim.petrol <= 0 && sim.running) {
          sim.petrol = 0;
          triggerGameOver('petrol');
        }

        // --- POLICE CHASE EVERY 300m (Level Mode only — Endless Mode is pure crash-only survival!) ---
        const nearLevelFinish = mode === 'level' && sim.distanceMeters >= cfg.targetMeters - 45;
        if (
          mode === 'level' &&
          sim.running &&
          !sim.policeActive &&
          sim.distanceMeters >= sim.nextPoliceAt &&
          !nearLevelFinish
        ) {
          sim.policeActive = true;
          sim.policeGap = 1.0;
          sim.policeLane = sim.currentLane;
          sim.policeCoins = 0;
          sim.policeShortcutTimer = 2.4;
          sim.nextPoliceAt += POLICE_INTERVAL_METERS;
          sound.startSiren();
          showCenterAlert(`POLICE! Coins 0/${POLICE_COINS_TO_ESCAPE}`, 'police', 1500);
        }

        if (sim.policeActive && sim.running) {
          sim.policeLane += (sim.currentLane - sim.policeLane) * Math.min(1, dt * 5.2);
          sim.policeGap -= dt * 0.088;

          sim.policeShortcutTimer -= dt;
          if (sim.policeShortcutTimer <= 0 && sim.shortcuts.length === 0) {
            const safeLanes = getOpenLanesAtHorizon(Z_FAR - 8.5);
            const candidates: LaneIndex[] = safeLanes.length > 0 ? safeLanes : ALL_LANES;
            const lane = candidates[Math.floor(Math.random() * candidates.length)];
            sim.shortcuts.push({
              id: sim.nextEntityId++,
              lane,
              z: Z_FAR + 1.0,
              triggered: false,
            });
            sim.policeShortcutTimer = 5.2;
          }

          if (sim.policeGap <= 0.04) {
            sim.policeGap = 0.02;
            sim.screenShake = 0.34;
            sound.playCrash();
            spawnBurst(bikeScreenX, bikeGroundY - 24 * bikeScale, 14, '#EF4444', 130);
            spawnBurst(bikeScreenX, bikeGroundY - 24 * bikeScale, 14, '#3B82F6', 130);
            triggerGameOver('police');
          }
        } else if (sim.policeRetreatAnim > 0) {
          sim.policeRetreatAnim = Math.max(0, sim.policeRetreatAnim - dt);
          sim.policeGap += dt * 1.1;
        }

        // Scroll buildings matching current theme
        for (const b of sim.buildings) {
          b.z -= sim.worldSpeed * dt;
          if (b.z + b.depth < Z_NEAR * 0.45) {
            const recycled = createBuilding(
              sim.nextBuildingId++,
              b.side,
              Z_FAR + Math.random() * 1.4,
              activeTheme
            );
            Object.assign(b, recycled);
          }
        }

        // --- SPAWN TRAFFIC ACROSS ALL 4 LANES (0, 1, 2, 3) ---
        sim.trafficTimer -= dt;
        if (sim.trafficTimer <= 0) {
          if (mode === 'endless') {
            // Endless Mode gradual 30-second traffic waves:
            // 0-30s: 1-2 cars max | 30-60s: 2-3 cars | 60-90s: 3-4 cars | 90-120s: 4-5 cars | 120-150s: 5-6 cars | 150s+: full highway rush (always >=1 open lane!)
            const elapsed = sim.endlessElapsedSec;
            const maxActiveCars =
              elapsed < 30 ? 2 : elapsed < 60 ? 3 : elapsed < 90 ? 4 : elapsed < 120 ? 5 : elapsed < 150 ? 6 : 8;
            const pairChance =
              elapsed < 30 ? 0.0 : elapsed < 60 ? 0.22 : elapsed < 90 ? 0.42 : elapsed < 120 ? 0.58 : elapsed < 150 ? 0.72 : 0.82;
            const tripleChance =
              elapsed < 90 ? 0.0 : elapsed < 120 ? 0.12 : elapsed < 150 ? 0.24 : 0.36;
            const minInt =
              elapsed < 30 ? 2.25 : elapsed < 60 ? 1.68 : elapsed < 90 ? 1.32 : elapsed < 120 ? 1.06 : elapsed < 150 ? 0.86 : 0.72;
            const maxInt =
              elapsed < 30 ? 3.05 : elapsed < 60 ? 2.28 : elapsed < 90 ? 1.82 : elapsed < 120 ? 1.48 : elapsed < 150 ? 1.22 : 1.02;

            const activeTrafficCount = sim.traffic.filter((v) => !v.knockedDir).length;
            const openLanes = getOpenLanesAtHorizon(Z_FAR - 10.5);

            if (activeTrafficCount < maxActiveCars && openLanes.length >= 2) {
              const lane = openLanes[Math.floor(Math.random() * openLanes.length)];
              const type = pickVehicleType(activeTheme);
              // Vehicles spawn right at Z_FAR (far horizon) so they are visible from afar and never pop suddenly!
              sim.traffic.push({
                id: sim.nextEntityId++,
                type,
                lane,
                z: Z_FAR,
                speedFactor: type === 'car' ? 1.04 : type === 'rickshaw' ? 1.02 : 1.0,
                accentColor: pickVehicleColor(type),
              });

              if (
                activeTrafficCount + 1 < maxActiveCars &&
                openLanes.length >= 3 &&
                Math.random() < pairChance
              ) {
                const remaining = openLanes.filter((l) => l !== lane);
                const lane2 = remaining[Math.floor(Math.random() * remaining.length)];
                const type2 = pickVehicleType(activeTheme);
                sim.traffic.push({
                  id: sim.nextEntityId++,
                  type: type2,
                  lane: lane2,
                  z: Z_FAR,
                  speedFactor: 1.01,
                  accentColor: pickVehicleColor(type2),
                });

                if (
                  activeTrafficCount + 2 < maxActiveCars &&
                  remaining.length >= 3 &&
                  Math.random() < tripleChance
                ) {
                  const rem3 = remaining.filter((l) => l !== lane2);
                  const lane3 = rem3[Math.floor(Math.random() * rem3.length)];
                  const type3 = pickVehicleType(activeTheme);
                  sim.traffic.push({
                    id: sim.nextEntityId++,
                    type: type3,
                    lane: lane3,
                    z: Z_FAR,
                    speedFactor: 1.0,
                    accentColor: pickVehicleColor(type3),
                  });
                }
              }
            }

            sim.trafficTimer = minInt + Math.random() * Math.max(0.2, maxInt - minInt);
          } else {
            const openLanes = getOpenLanesAtHorizon(Z_FAR - 9.5);
            if (openLanes.length >= 2) {
              const lane = openLanes[Math.floor(Math.random() * openLanes.length)];
              const type = pickVehicleType(activeTheme);
              const speedFactor =
                type === 'car'
                  ? 1.1
                  : type === 'rickshaw'
                    ? 1.06
                    : type === 'chingchi'
                      ? 1.05
                      : type === 'bus'
                        ? 1.03
                        : 1.02;
              sim.traffic.push({
                id: sim.nextEntityId++,
                type,
                lane,
                z: Z_FAR,
                speedFactor,
                accentColor: pickVehicleColor(type),
              });

              const pairChance = Math.min(0.65, cfg.pairTrafficChance + 0.12);
              if (openLanes.length >= 3 && Math.random() < pairChance) {
                const remaining = openLanes.filter((l) => l !== lane);
                const lane2 = remaining[Math.floor(Math.random() * remaining.length)];
                const type2 = pickVehicleType(activeTheme);
                sim.traffic.push({
                  id: sim.nextEntityId++,
                  type: type2,
                  lane: lane2,
                  z: Z_FAR + 1.8,
                  speedFactor: 1.05,
                  accentColor: pickVehicleColor(type2),
                });

                if (remaining.length >= 3 && Math.random() < pairChance * 0.45) {
                  const rem3 = remaining.filter((l) => l !== lane2);
                  const lane3 = rem3[Math.floor(Math.random() * rem3.length)];
                  const type3 = pickVehicleType(activeTheme);
                  sim.traffic.push({
                    id: sim.nextEntityId++,
                    type: type3,
                    lane: lane3,
                    z: Z_FAR + 3.4,
                    speedFactor: 1.04,
                    accentColor: pickVehicleColor(type3),
                  });
                }
              }
            }

            const speedPaceFactor = Math.max(
              0.9,
              Math.min(1.35, 62 / Math.max(START_SPEED_KMH, sim.currentKmh))
            );
            sim.trafficTimer =
              (cfg.trafficMinInterval +
                Math.random() * (cfg.trafficMaxInterval - cfg.trafficMinInterval)) *
              speedPaceFactor *
              0.92;
          }
        }

        // --- SPAWN GOLDEN COINS ACROSS ALL 4 LANES (Lines of 3-5, richer as you go further in Endless!) ---
        sim.coinTimer -= dt;
        if (sim.coinTimer <= 0) {
          const safeCoinLanes = getOpenLanesAtHorizon(Z_FAR - 6.5);
          const candidates: LaneIndex[] = safeCoinLanes.length > 0 ? safeCoinLanes : ALL_LANES;
          const lane = candidates[Math.floor(Math.random() * candidates.length)];
          const count =
            mode === 'endless' && sim.distanceMeters >= 1500
              ? 4 + (Math.random() < 0.45 ? 1 : 0)
              : Math.random() < 0.5
                ? 3
                : 4;
          for (let i = 0; i < count; i++) {
            sim.coins.push({
              id: sim.nextEntityId++,
              lane,
              z: Z_FAR + i * 2.0,
              collected: false,
            });
          }
          sim.coinTimer = sim.policeActive
            ? 1.25 + Math.random() * 0.45
            : mode === 'endless'
              ? Math.max(1.25, 1.85 - Math.min(0.5, sim.distanceMeters / 5000)) + Math.random() * 0.55
              : 2.0 + Math.random() * 0.75;
        }

        // --- SPAWN PETROL BOTTLE (ALL 4 LANES) ---
        sim.petrolTimer -= dt;
        const needsUrgentFuel = sim.petrol < 44 && sim.petrols.length === 0;
        if (sim.petrolTimer <= 0 || needsUrgentFuel) {
          const safeFuelLanes = getOpenLanesAtHorizon(Z_FAR - 7.5);
          const candidates: LaneIndex[] = safeFuelLanes.length > 0 ? safeFuelLanes : ALL_LANES;
          const lane = candidates[Math.floor(Math.random() * candidates.length)];
          sim.petrols.push({
            id: sim.nextEntityId++,
            lane,
            z: Z_FAR + 1.2,
            collected: false,
          });
          sim.petrolTimer = 8.4 + Math.random() * 2.2;
        }

        // --- SPAWN POWER-UPS (ALL 4 LANES) ---
        const spawnRoadPowerUp = (type: PowerUpType) => {
          const safeLanes = getOpenLanesAtHorizon(Z_FAR - 7.5);
          const candidates: LaneIndex[] = safeLanes.length > 0 ? safeLanes : ALL_LANES;
          const lane = candidates[Math.floor(Math.random() * candidates.length)];
          sim.powerUps.push({
            id: sim.nextEntityId++,
            type,
            lane,
            z: Z_FAR + 1.4,
            collected: false,
          });
        };

        if (sim.distanceMeters >= sim.nextShieldAt - 30) {
          spawnRoadPowerUp('shield');
          sim.nextShieldAt += SHIELD_INTERVAL_METERS;
        }
        if (sim.distanceMeters >= sim.nextMagnetAt - 30) {
          spawnRoadPowerUp('magnet');
          sim.nextMagnetAt += MAGNET_INTERVAL_METERS;
        }
        if (sim.distanceMeters >= sim.nextDoubleCoinAt - 30) {
          spawnRoadPowerUp('doubleCoin');
          sim.nextDoubleCoinAt += DOUBLE_COIN_INTERVAL_METERS;
        }
        if (sim.distanceMeters >= sim.nextNitroAt - 30) {
          spawnRoadPowerUp('nitro');
          sim.nextNitroAt += NITRO_INTERVAL_METERS;
        }

        // --- STEP 10: SPAWN KARACHI FUNNY ROAD ELEMENTS (ALL 4 LANES) ---
        sim.biryaniTimer -= dt;
        if (sim.biryaniTimer <= 0) {
          const safeLanes = getOpenLanesAtHorizon(Z_FAR - 8.5);
          if (safeLanes.length >= 2) {
            const lane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
            sim.biryaniBags.push({
              id: sim.nextEntityId++,
              lane,
              z: Z_FAR + 1.1,
            });
          }
          sim.biryaniTimer = 11.5 + Math.random() * 4.5;
        }

        sim.chaiTimer -= dt;
        if (sim.chaiTimer <= 0) {
          const safeLanes = getOpenLanesAtHorizon(Z_FAR - 7.5);
          const candidates: LaneIndex[] = safeLanes.length > 0 ? safeLanes : ALL_LANES;
          const lane = candidates[Math.floor(Math.random() * candidates.length)];
          sim.chaiTrays.push({
            id: sim.nextEntityId++,
            lane,
            z: Z_FAR + 1.3,
            collected: false,
          });
          sim.chaiTimer = 10.5 + Math.random() * 4.5;
        }

        // --- UPDATE TRAFFIC & COLLISIONS ---
        for (let i = sim.traffic.length - 1; i >= 0; i--) {
          const v = sim.traffic[i];

          // Traffic knocked aside by Nitro flies cleanly off the road
          if (v.knockedDir) {
            v.z -= sim.worldSpeed * 0.65 * dt;
            v.knockedOffset = (v.knockedOffset ?? 0) + v.knockedDir * dt * 3.1;
            v.knockedSpin = (v.knockedSpin ?? 0) + v.knockedDir * dt * 5.4;
            if (Math.abs(v.knockedOffset) > 2.4 || v.z < 0.62) {
              sim.traffic.splice(i, 1);
            }
            continue;
          }

          // Step 10 Horn Dodge: traffic slides slightly sideways for 1 second when honked!
          if (v.hornDodgeTimer && v.hornDodgeTimer > 0) {
            v.hornDodgeTimer = Math.max(0, v.hornDodgeTimer - dt);
            const targetOff = (v.hornDodgeDir ?? 1) * 0.52;
            v.hornDodgeOffset =
              (v.hornDodgeOffset ?? 0) + (targetOff - (v.hornDodgeOffset ?? 0)) * Math.min(1, dt * 11);
          } else if (v.hornDodgeOffset && Math.abs(v.hornDodgeOffset) > 0.005) {
            v.hornDodgeOffset += (0 - v.hornDodgeOffset) * Math.min(1, dt * 7);
          } else {
            v.hornDodgeOffset = 0;
          }

          v.z -= sim.worldSpeed * v.speedFactor * dt;

          const effectiveVehicleLane = v.lane + (v.hornDodgeOffset ?? 0);

          if (
            sim.running &&
            Math.abs(v.z - BIKE_Z) < 0.42 &&
            Math.abs(sim.currentLane - effectiveVehicleLane) < 0.52
          ) {
            // 1. NITRO ACTIVE: No Game Over — knock traffic sideways off the road!
            if (sim.nitroTimer > 0) {
              v.knockedDir =
                v.lane < sim.currentLane
                  ? -1
                  : v.lane > sim.currentLane
                    ? 1
                    : Math.random() < 0.5
                      ? -1
                      : 1;
              v.knockedOffset = 0.02;
              v.knockedSpin = v.knockedDir * 0.12;
              sim.screenShake = Math.max(sim.screenShake, 0.18);
              sound.playNitroSmash();
              spawnBurst(bikeScreenX, bikeGroundY - 40 * bikeScale, 12, '#F97316', 150);
              spawnBurst(bikeScreenX, bikeGroundY - 40 * bikeScale, 8, '#FEF08A', 130);
              showCenterAlert('NITRO SMASH!', 'orange', 1500);
              continue;
            }

            // 2. SHIELD ACTIVE: No Game Over — Shield breaks with "Shield Toot Gaya!"
            if (sim.shieldTimer > 0) {
              sim.shieldTimer = 0;
              sim.invulnTimer = Math.max(sim.invulnTimer, 0.9);
              sim.screenShake = 0.24;
              sound.playShieldBreak();
              spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 18, '#FACC15', 160);
              spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 10, '#FEF9C3', 135);
              showCenterAlert('Shield Broken!', 'gold', 1500);
              sim.traffic.splice(i, 1);
              continue;
            }

            // 3. NORMAL COLLISION: Red flash + Screen shake + Haptic + 1 life lost
            if (sim.invulnTimer <= 0 && sim.boostTimer <= 0) {
              sim.hearts = Math.max(0, sim.hearts - 1);
              sim.noCrashStartMeters = sim.distanceMeters;
              sim.noCrashSeconds = 0;
              sim.screenShake = 0.42;
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate([70, 30, 70]);
              }
              sound.playCrash();
              spawnBurst(bikeScreenX, bikeGroundY - 35 * bikeScale, 14, '#F97316', 140);
              spawnBurst(bikeScreenX, bikeGroundY - 35 * bikeScale, 10, '#FEF08A', 120);
              triggerCrashVisual();
              sim.traffic.splice(i, 1);

              if (sim.policeActive) {
                sim.policeGap = Math.max(0.08, sim.policeGap - 0.16);
              }

              if (sim.hearts <= 0) {
                triggerGameOver('crash', 680);
              } else {
                sim.invulnTimer = INVULN_DURATION;
                sim.crashSlowTimer = CRASH_SLOW_DURATION;
                sim.currentKmh = START_SPEED_KMH;
              }
              continue;
            }
          }

          // NEAR MISS DETECTION: closely passing traffic in an adjacent lane OR jumping over it!
          if (
            sim.running &&
            !v.nearMissed &&
            !v.knockedDir &&
            v.z < BIKE_Z - 0.12 &&
            v.z > BIKE_Z - 1.35
          ) {
            const laneGap = Math.abs(sim.currentLane - effectiveVehicleLane);
            const closeAdjacentPass = laneGap >= 0.52 && laneGap <= 1.25;
            const jumpOverPass = laneGap < 0.52 && sim.jumpY > 42;
            if (closeAdjacentPass || jumpOverPass) {
              v.nearMissed = true;
              // Near Miss Bonus: +50 Points (+30% extra at Night in Level mode; crisp +50 in Endless!)
              const nmPoints =
                mode === 'endless' ? 50 : activeWeather === 'night' ? Math.round(50 * 1.3) : 50;
              sim.score += nmPoints;
              sound.playNearMiss();
              spawnBurst(bikeScreenX, bikeGroundY - 38 * bikeScale, 10, '#38BDF8', 115);
              spawnFloatText(bikeScreenX, bikeGroundY - 96 * bikeScale, `NEAR MISS! +${nmPoints}`, '#38BDF8');
              showCenterAlert(
                mode === 'endless'
                  ? `NEAR MISS! +${nmPoints}`
                  : v.type === 'rickshaw'
                    ? `Close Pass! +${nmPoints}`
                    : `NEAR MISS! +${nmPoints}`,
                mode === 'endless' ? 'sky' : v.type === 'rickshaw' ? 'gold' : 'sky',
                1100
              );
              const nmMission = dailyMissionsRef.current.find((m) => m.metric === 'near_miss');
              const nextNmCount = (nmMission?.progress ?? 0) + 1;
              const willCompleteNm =
                nmMission && !nmMission.completed && nextNmCount >= nmMission.target;
              onMissionProgressRef.current?.({ addNearMiss: 1 });
              sim.singleRaceEscapes += 1;
              onAchievementProgressRef.current?.({ singleRaceEscapes: sim.singleRaceEscapes });
              if (willCompleteNm) {
                sound.playMissionComplete();
                showMissionToast(`Near Miss: ${nmMission.target}/${nmMission.target} ✓`, true);
              } else if (nmMission && !nmMission.completed) {
                showMissionToast(`Near Miss: ${nextNmCount}/${nmMission.target}`, true);
              }
            }
          }

          if (v.z < 0.62) {
            sim.traffic.splice(i, 1);
          }
        }

        // --- STEP 10: UPDATE BIRYANI KA THAILA (Dodge cleanly for "Biryani Bach Gayi!") ---
        for (let i = sim.biryaniBags.length - 1; i >= 0; i--) {
          const bag = sim.biryaniBags[i];
          bag.z -= sim.worldSpeed * dt;

          const hitBiryani =
            sim.running &&
            !bag.hit &&
            Math.abs(bag.z - BIKE_Z) < 0.42 &&
            Math.abs(sim.currentLane - bag.lane) < 0.5 &&
            sim.jumpY < 38;

          if (hitBiryani) {
            bag.hit = true;
            if (sim.nitroTimer > 0) {
              sound.playNitroSmash();
              spawnBurst(bikeScreenX, bikeGroundY - 30 * bikeScale, 12, '#F59E0B', 130);
              showCenterAlert('BIRYANI FLYING!', 'orange', 1500);
              sim.biryaniBags.splice(i, 1);
              continue;
            }
            if (sim.shieldTimer > 0) {
              sim.shieldTimer = 0;
              sim.invulnTimer = Math.max(sim.invulnTimer, 0.9);
              sim.screenShake = 0.22;
              sound.playShieldBreak();
              showCenterAlert('Shield Broken!', 'gold', 1500);
              sim.biryaniBags.splice(i, 1);
              continue;
            }
            if (sim.invulnTimer <= 0 && sim.boostTimer <= 0) {
              sim.hearts = Math.max(0, sim.hearts - 1);
              sim.noCrashStartMeters = sim.distanceMeters;
              sim.noCrashSeconds = 0;
              sim.screenShake = 0.36;
              sound.playCrash();
              spawnBurst(bikeScreenX, bikeGroundY - 28 * bikeScale, 12, '#EF4444', 120);
              triggerCrashVisual();
              sim.biryaniBags.splice(i, 1);
              if (sim.hearts <= 0) {
                triggerGameOver('crash', 680);
              } else {
                sim.invulnTimer = INVULN_DURATION;
                sim.crashSlowTimer = CRASH_SLOW_DURATION;
                sim.currentKmh = START_SPEED_KMH;
              }
              continue;
            }
          }

          // Cleanly dodged Biryani Ka Thaila!
          if (sim.running && !bag.dodged && !bag.hit && bag.z < BIKE_Z - 0.35) {
            bag.dodged = true;
            const bonusPts = activeWeather === 'night' ? Math.round(35 * 1.3) : 35;
            sim.score += bonusPts;
            sound.playBiryaniDodge();
            showCenterAlert(`Biryani Dodged! +${bonusPts}`, 'orange', 1500);
          }

          if (bag.z < 0.62) {
            sim.biryaniBags.splice(i, 1);
          }
        }

        // --- STEP 10: UPDATE CHAI WALA TRAY (Collect for +3 Coins + "Chai Pilo Bhai!") ---
        for (let i = sim.chaiTrays.length - 1; i >= 0; i--) {
          const chai = sim.chaiTrays[i];
          chai.z -= sim.worldSpeed * dt;

          if (
            !chai.collected &&
            sim.running &&
            Math.abs(chai.z - BIKE_Z) < 0.62 &&
            Math.abs(sim.currentLane - chai.lane) < 0.58
          ) {
            chai.collected = true;
            const bonusCoins = 3;
            const chaiPoints = activeWeather === 'night' ? Math.round(30 * 1.3) : 30;
            sim.coinsCount += bonusCoins;
            sim.score += chaiPoints;
            onMissionProgressRef.current?.({ addCoins: bonusCoins });
            sound.playChaiPickup();
            spawnBurst(bikeScreenX, bikeGroundY - 40 * bikeScale, 14, '#F59E0B', 115);
            showCenterAlert('Hot Tea Bonus! +3 Coins', 'green', 1500);
            sim.chaiTrays.splice(i, 1);
            continue;
          }

          if (chai.z < 0.62) {
            sim.chaiTrays.splice(i, 1);
          }
        }

        // --- UPDATE COINS & PICKUPS (Magnet Pull + Double Coin x2 Score!) ---
        for (let i = sim.coins.length - 1; i >= 0; i--) {
          const c = sim.coins[i];
          c.z -= sim.worldSpeed * dt;

          // Magnet smoothly pulls all nearby coins straight to the bike!
          if (sim.magnetTimer > 0 && !c.collected && c.z > BIKE_Z - 0.6 && c.z < BIKE_Z + 11.5) {
            c.magnetized = true;
            c.lane += (sim.currentLane - c.lane) * Math.min(1, dt * 13.5);
            if (c.z > BIKE_Z) {
              c.z -= sim.worldSpeed * 0.85 * dt;
            }
          }

          if (
            !c.collected &&
            sim.running &&
            Math.abs(c.z - BIKE_Z) < (c.magnetized ? 0.8 : 0.56) &&
            Math.abs(sim.currentLane - c.lane) < (c.magnetized ? 0.72 : 0.56)
          ) {
            c.collected = true;
            const isDouble = sim.doubleCoinTimer > 0;
            const basePoints = isDouble ? 20 : 10;
            // Night Bonus: +30% Extra Score!
            const coinPoints =
              activeWeather === 'night' ? Math.round(basePoints * 1.3) : basePoints;

            // Rainy Bonus: Double Coins (2x coins on every pickup in Baarish!)
            let coinsGained = 1;
            let gotRainBonusCoin = false;
            if (activeWeather === 'rainy') {
              coinsGained = 2;
              gotRainBonusCoin = true;
            }

            sim.coinsCount += coinsGained;
            sim.score += coinPoints;

            // Live Coin Mission update + brief 2-second toast ("Coins: 46/100")
            const coinMission = dailyMissionsRef.current.find((m) => m.metric === 'coins');
            const nextCoinProg = (coinMission?.progress ?? 0) + coinsGained;
            const willCompleteCoins =
              coinMission &&
              !coinMission.completed &&
              nextCoinProg >= coinMission.target;
            onMissionProgressRef.current?.({ addCoins: coinsGained });
            if (willCompleteCoins) {
              sound.playMissionComplete();
              showCenterAlert('MISSION COMPLETE! 🎉', 'green', 1500);
              showMissionToast(`Coins: ${coinMission.target}/${coinMission.target} ✓`, true);
            } else if (coinMission && !coinMission.completed && nextCoinProg % 5 === 0) {
              showMissionToast(`Coins: ${nextCoinProg}/${coinMission.target}`);
            }
            if (c.magnetized) {
              sound.playMagnetCoinZip();
            }
            sound.playCoinChing();
            spawnBurst(
              bikeScreenX,
              bikeGroundY - 40 * bikeScale,
              isDouble || gotRainBonusCoin ? 10 : 7,
              c.magnetized ? '#38BDF8' : '#FACC15',
              95
            );
            spawnFloatText(
              bikeScreenX,
              bikeGroundY - 108 * bikeScale,
              `+${coinsGained}`,
              gotRainBonusCoin ? '#38BDF8' : '#FACC15'
            );

            if (sim.policeActive) {
              sim.policeCoins += 1;
              if (sim.policeCoins >= POLICE_COINS_TO_ESCAPE) {
                sim.policeActive = false;
                sim.policeRetreatAnim = 0.9;
                sim.shortcuts = [];
                sound.stopSiren();
                sound.playShortcutBoost();
                spawnBurst(bikeScreenX, bikeGroundY - 50 * bikeScale, 16, '#22C55E', 130);
                showCenterAlert('POLICE ESCAPED!', 'green', 1500);
                sim.singleRaceEscapes += 1;
                onAchievementProgressRef.current?.({
                  addPoliceEscapes: 1,
                  singleRaceEscapes: sim.singleRaceEscapes,
                });
              } else {
                showCenterAlert(
                  `POLICE! Coins ${sim.policeCoins}/${POLICE_COINS_TO_ESCAPE}`,
                  'police',
                  1500
                );
              }
            }

            sim.coins.splice(i, 1);
            continue;
          }

          if (c.z < 0.65) {
            sim.coins.splice(i, 1);
          }
        }

        // --- UPDATE POWER-UPS ON ROAD ---
        for (let i = sim.powerUps.length - 1; i >= 0; i--) {
          const pu = sim.powerUps[i];
          pu.z -= sim.worldSpeed * dt;

          if (
            !pu.collected &&
            sim.running &&
            Math.abs(pu.z - BIKE_Z) < 0.68 &&
            Math.abs(sim.currentLane - pu.lane) < 0.64
          ) {
            pu.collected = true;
            sim.powerUpsUsed += 1;

            if (pu.type === 'shield') {
              sim.shieldTimer = SHIELD_DURATION;
              sound.playShieldPickup();
              spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 16, '#FACC15', 135);
              showCenterAlert('GOLDEN SHIELD · 5s', 'gold', 1500);
            } else if (pu.type === 'magnet') {
              sim.magnetTimer = MAGNET_DURATION;
              sound.playMagnetPickup();
              spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 16, '#38BDF8', 135);
              showCenterAlert('COIN MAGNET · 5s', 'sky', 1500);
            } else if (pu.type === 'doubleCoin') {
              sim.doubleCoinTimer = DOUBLE_COIN_DURATION;
              sound.playDoubleCoinPickup();
              spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 16, '#FACC15', 140);
              showCenterAlert('DOUBLE COIN x2 · 10s', 'gold', 1500);
            } else if (pu.type === 'nitro') {
              sim.nitroTimer = NITRO_DURATION;
              sim.crashSlowTimer = 0;
              sim.screenShake = Math.max(sim.screenShake, 0.22);
              sound.playNitroPickup();
              spawnBurst(bikeScreenX, bikeGroundY - 35 * bikeScale, 18, '#F97316', 150);
              spawnBurst(bikeScreenX, bikeGroundY - 35 * bikeScale, 12, '#EF4444', 140);
              showCenterAlert('NITRO BOOST · 140km/h!', 'orange', 1500);
            }

            sim.powerUps.splice(i, 1);
            continue;
          }

          if (pu.z < 0.62) {
            sim.powerUps.splice(i, 1);
          }
        }

        // --- UPDATE PETROL BOTTLES ---
        for (let i = sim.petrols.length - 1; i >= 0; i--) {
          const p = sim.petrols[i];
          p.z -= sim.worldSpeed * dt;

          if (
            !p.collected &&
            sim.running &&
            Math.abs(p.z - BIKE_Z) < 0.62 &&
            Math.abs(sim.currentLane - p.lane) < 0.58
          ) {
            p.collected = true;
            sim.petrol = 100;
            sound.playPetrolRefill();
            spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 12, '#22C55E', 110);
            showCenterAlert('PETROL FULL!', 'green', 1500);
            sim.petrols.splice(i, 1);
            continue;
          }

          if (p.z < 0.65) {
            sim.petrols.splice(i, 1);
          }
        }

        // --- UPDATE SHORTCUT GATES ---
        for (let i = sim.shortcuts.length - 1; i >= 0; i--) {
          const sc = sim.shortcuts[i];
          sc.z -= sim.worldSpeed * dt;

          if (
            !sc.triggered &&
            sim.running &&
            Math.abs(sc.z - BIKE_Z) < 0.68 &&
            Math.abs(sim.currentLane - sc.lane) < 0.62
          ) {
            sc.triggered = true;
            sim.policeActive = false;
            sim.policeRetreatAnim = 0.9;
            sim.boostTimer = 1.25;
            sim.invulnTimer = Math.max(sim.invulnTimer, 1.35);
            sound.stopSiren();
            sound.playShortcutBoost();
            spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 18, '#22C55E', 150);
            spawnBurst(bikeScreenX, bikeGroundY - 45 * bikeScale, 12, '#FACC15', 140);
            showCenterAlert('SHORTCUT ESCAPE!', 'green', 1500);
            sim.singleRaceEscapes += 1;
            onAchievementProgressRef.current?.({
              addPoliceEscapes: 1,
              singleRaceEscapes: sim.singleRaceEscapes,
            });
            sim.shortcuts.splice(i, 1);
            continue;
          }

          if (sc.z < 0.62) {
            sim.shortcuts.splice(i, 1);
          }
        }

        // Exhaust puffs (roaring rocket embers when Nitro is active!)
        sim.exhaustAccum += dt;
        const exhaustInterval = sim.nitroTimer > 0 ? 0.028 : 0.095;
        if (sim.exhaustAccum >= exhaustInterval) {
          sim.exhaustAccum = 0;
          if (sim.nitroTimer > 0) {
            sim.particles.push({
              x: bikeScreenX + (Math.random() - 0.5) * 18 * bikeScale,
              y: bikeGroundY - sim.jumpY - 8 * bikeScale,
              vx: (Math.random() - 0.5) * 55,
              vy: 95 + Math.random() * 80,
              radius: (5.5 + Math.random() * 4.5) * bikeScale,
              alpha: 0.92,
              life: 0,
              maxLife: 0.28,
              color: Math.random() < 0.45 ? '#FEF08A' : '#F97316',
            });
          } else {
            sim.particles.push({
              x: bikeScreenX + 18 * bikeScale,
              y: bikeGroundY - sim.jumpY - 14 * bikeScale,
              vx: 14 + (Math.random() - 0.5) * 18,
              vy: 28 + Math.random() * 20,
              radius: 3.5 * bikeScale,
              alpha: sim.boostTimer > 0 ? 0.85 : 0.58,
              life: 0,
              maxLife: 0.42,
              color:
                sim.boostTimer > 0
                  ? '#4ADE80'
                  : bk.hasFireEffect || bk.isGoldKing
                    ? '#FEF08A'
                    : 'rgba(255, 255, 255, 0.9)',
            });
          }
        }

        // Push HUD updates only when displayed values change
        const roundedPetrol = Math.ceil(sim.petrol);
        const roundedKmh = Math.round(sim.currentKmh);
        const shieldSec = Math.ceil(sim.shieldTimer);
        const magnetSec = Math.ceil(sim.magnetTimer);
        const doubleCoinSec = Math.ceil(sim.doubleCoinTimer);
        const nitroSec = Math.ceil(sim.nitroTimer);
        const hornCooldownSec = Math.ceil(sim.hornCooldown);
        const hornCooldownPct = Math.round((sim.hornCooldown / HORN_COOLDOWN_SEC) * 100);
        const prevHud = lastHudRef.current;
        if (
          prevHud.score !== sim.score ||
          prevHud.coins !== sim.coinsCount ||
          prevHud.hearts !== sim.hearts ||
          prevHud.maxHearts !== sim.maxHearts ||
          prevHud.distanceMeters !== sim.distanceMeters ||
          prevHud.petrol !== roundedPetrol ||
          prevHud.speedKmh !== roundedKmh ||
          prevHud.speedBarPct !== currentSpeedBarPct ||
          prevHud.policeActive !== sim.policeActive ||
          prevHud.policeCoins !== sim.policeCoins ||
          prevHud.isNight !== activeIsNight ||
          prevHud.weather !== activeWeather ||
          prevHud.shieldSec !== shieldSec ||
          prevHud.magnetSec !== magnetSec ||
          prevHud.doubleCoinSec !== doubleCoinSec ||
          prevHud.nitroSec !== nitroSec ||
          prevHud.powerUpsUsed !== sim.powerUpsUsed ||
          prevHud.hornCooldownSec !== hornCooldownSec ||
          prevHud.activeLane !== sim.targetLane ||
          prevHud.endlessDiamonds !== sim.endlessDiamondsEarned ||
          Math.abs(prevHud.hornCooldownPct - hornCooldownPct) >= 5
        ) {
          const nextHud: HudSnapshot = {
            score: sim.score,
            coins: sim.coinsCount,
            hearts: sim.hearts,
            maxHearts: sim.maxHearts,
            distanceMeters: sim.distanceMeters,
            petrol: roundedPetrol,
            speedKmh: roundedKmh,
            speedBarPct: currentSpeedBarPct,
            policeActive: sim.policeActive,
            policeCoins: sim.policeCoins,
            isNight: activeIsNight,
            weather: activeWeather,
            shieldSec,
            magnetSec,
            doubleCoinSec,
            nitroSec,
            powerUpsUsed: sim.powerUpsUsed,
            hornCooldownPct,
            hornCooldownSec,
            activeLane: sim.targetLane,
            endlessDiamonds: sim.endlessDiamondsEarned,
          };
          lastHudRef.current = nextHud;
          setHud(nextHud);
        }
      }

      // Particles & floating texts (frozen while Paused)
      if (!pausedRef.current) {
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            sim.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.radius += dt * 14;
        }

        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.life += dt;
          ft.y -= 54 * dt;
          if (ft.life >= ft.maxLife) {
            sim.floatingTexts.splice(i, 1);
          }
        }
      }

      // --- RENDER SCENE ---
      ctx.save();
      const nitroShakeMag = sim.running && !pausedRef.current && sim.nitroTimer > 0 ? 3.2 : 0;
      const crashShakeMag =
        !pausedRef.current && sim.screenShake > 0 ? (sim.screenShake / 0.28) * 8 : 0;
      const totalShake = Math.max(nitroShakeMag, crashShakeMag);
      if (totalShake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * totalShake * 2,
          (Math.random() - 0.5) * totalShake * 2
        );
      }

      drawKarachiSky(ctx, w, h, horizonY, sim.engineTime, activeTheme, activeWeather);
      drawThreeLaneRoad(
        ctx,
        w,
        h,
        horizonY,
        roadBottomHalfW,
        sim.distance,
        activeTheme,
        activeWeather,
        sim.engineTime
      );

      sim.buildings.sort((a, b) => b.z - a.z);
      for (const b of sim.buildings) {
        drawPerspectiveBuilding(
          ctx,
          b,
          w,
          h,
          horizonY,
          roadBottomHalfW,
          Z_NEAR,
          Z_FAR,
          activeTheme,
          activeWeather,
          sim.engineTime
        );
      }

      type DrawItem = { z: number; draw: () => void };
      const drawQueue: DrawItem[] = [];

      for (const c of sim.coins) {
        if (c.z > Z_FAR || c.collected) continue;
        const proj = projectZ(c.z);
        const ex = cx + laneToRoadU(c.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 0.92;
        drawQueue.push({
          z: c.z,
          draw: () => drawGoldenCoin(ctx, ex, proj.y, es, sim.engineTime, c.id),
        });
      }

      for (const p of sim.petrols) {
        if (p.z > Z_FAR || p.collected) continue;
        const proj = projectZ(p.z);
        const ex = cx + laneToRoadU(p.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 0.96;
        drawQueue.push({
          z: p.z,
          draw: () => drawPetrolBottle(ctx, ex, proj.y, es, sim.engineTime),
        });
      }

      for (const pu of sim.powerUps) {
        if (pu.z > Z_FAR || pu.collected) continue;
        const proj = projectZ(pu.z);
        const ex = cx + laneToRoadU(pu.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 1.02;
        drawQueue.push({
          z: pu.z,
          draw: () => drawPowerUp(ctx, pu, ex, proj.y, es, sim.engineTime),
        });
      }

      for (const sc of sim.shortcuts) {
        if (sc.z > Z_FAR || sc.triggered) continue;
        const proj = projectZ(sc.z);
        const ex = cx + laneToRoadU(sc.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 0.95;
        drawQueue.push({
          z: sc.z,
          draw: () => drawShortcutGate(ctx, ex, proj.y, es, sim.engineTime),
        });
      }

      for (const bag of sim.biryaniBags) {
        if (bag.z > Z_FAR || bag.hit) continue;
        const proj = projectZ(bag.z);
        const ex = cx + laneToRoadU(bag.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 0.96;
        drawQueue.push({
          z: bag.z,
          draw: () => drawBiryaniBag(ctx, ex, proj.y, es, sim.engineTime),
        });
      }

      for (const chai of sim.chaiTrays) {
        if (chai.z > Z_FAR || chai.collected) continue;
        const proj = projectZ(chai.z);
        const ex = cx + laneToRoadU(chai.lane) * proj.roadHalf;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 0.98;
        drawQueue.push({
          z: chai.z,
          draw: () => drawChaiWalaTray(ctx, ex, proj.y, es, sim.engineTime),
        });
      }

      for (const v of sim.traffic) {
        if (v.z > Z_FAR) continue;
        const proj = projectZ(v.z);
        const knockShift = (v.knockedOffset ?? 0) * proj.roadHalf * 1.45;
        const hornShift = (v.hornDodgeOffset ?? 0) * (proj.roadHalf * 0.5);
        const ex = cx + laneToRoadU(v.lane) * proj.roadHalf + knockShift + hornShift;
        const es = (proj.rawScale / BIKE_REF_SCALE) * bikeScale * 1.04;
        drawQueue.push({
          z: v.z,
          draw: () => drawTrafficVehicle(ctx, v, ex, proj.y, es, sim.engineTime, activeIsNight),
        });
      }

      const pitchLift =
        sim.isAirborne && sim.jumpVel > 0 ? Math.min(1, sim.jumpVel / JUMP_VELOCITY) : 0;
      const bikeAlpha =
        sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 12) % 2 === 0 ? 0.28 : 1;

      drawQueue.push({
        z: BIKE_Z,
        draw: () => {
          const scaledJumpH = sim.jumpY * (bikeScale * 0.25 + 0.75);
          // Royal Emerald-Gold ground glow when Weekly Mission Super Bike Skin is equipped
          if ((bk.id === 'aura' || bk.id === 'valkyrie') && superBikeSkinEquippedRef.current) {
            ctx.save();
            const auraGrad = ctx.createRadialGradient(
              bikeScreenX,
              bikeGroundY + 4 * bikeScale,
              4 * bikeScale,
              bikeScreenX,
              bikeGroundY + 4 * bikeScale,
              44 * bikeScale
            );
            auraGrad.addColorStop(0, 'rgba(16, 185, 129, 0.55)');
            auraGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.35)');
            auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.ellipse(bikeScreenX, bikeGroundY + 4 * bikeScale, 44 * bikeScale, 15 * bikeScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.save();
          ctx.globalAlpha = bikeAlpha;
          drawRearBikeAndRider(
            ctx,
            bikeScreenX,
            bikeGroundY,
            bikeScale,
            {
              jumpHeight: scaledJumpH,
              leanAngle: sim.leanAngle,
              duckAmount: sim.duckAmount,
              wheelSpin: sim.wheelSpin,
              engineTime: sim.engineTime,
              pitchLift,
            },
            bk.id,
            activeIsNight,
            equippedSkinRef.current,
            bpCosmeticsRef.current,
            riderNameRef.current,
            'KH-258',
            undefined,
            bikeCustomRef.current
          );
          ctx.restore();

          if (sim.shieldTimer > 0 || sim.magnetTimer > 0 || sim.nitroTimer > 0) {
            drawBikePowerUpEffects(
              ctx,
              bikeScreenX,
              bikeGroundY,
              scaledJumpH,
              bikeScale,
              sim.engineTime,
              {
                shieldTimer: sim.shieldTimer,
                magnetTimer: sim.magnetTimer,
                nitroTimer: sim.nitroTimer,
              }
            );
          }
        },
      });

      drawQueue.sort((a, b) => b.z - a.z);
      for (const item of drawQueue) {
        item.draw();
      }

      // Police car chasing right from behind
      if (sim.policeActive || sim.policeRetreatAnim > 0) {
        const clampedGap = Math.max(0.02, Math.min(1.45, sim.policeGap));
        const policeY = bikeGroundY + 34 * bikeScale + clampedGap * (h - bikeGroundY + 45);
        const policeP = (policeY - horizonY) / (h - horizonY);
        const policeRoadHalf = roadBottomHalfW * (Math.max(0.4, policeP) + ROAD_PERSP_K) / (1 + ROAD_PERSP_K);
        const policeX = cx + laneToRoadU(sim.policeLane) * policeRoadHalf;
        const policeScale = bikeScale * (1.06 + clampedGap * 0.28);
        drawPoliceCarBehind(ctx, policeX, policeY, policeScale, sim.engineTime);
      }

      for (const p of sim.particles) {
        const progress = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = p.alpha * (1 - progress);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const ft of sim.floatingTexts) {
        const progress = ft.life / ft.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress * progress);
        ctx.font = `900 ${Math.round(18 * bikeScale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = activeIsNight ? '#0F172A' : '#FFFFFF';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Speed wind streaks intensify cleanly as km/h rises above 38 km/h for real velocity rush
      if (sim.running && sim.currentKmh > 38) {
        const windAlpha = Math.min(0.68, ((sim.currentKmh - 38) / 92) * 0.65);
        ctx.save();
        ctx.strokeStyle = activeIsNight
          ? 'rgba(186, 230, 253, 0.42)'
          : 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = sim.boostTimer > 0 || sim.nitroTimer > 0 ? 2.8 : 1.8;
        ctx.lineCap = 'round';
        const streakRate = 1.65 + (sim.currentKmh / 58) * 1.45;
        const streakCount = sim.currentKmh >= 85 ? 10 : 6;
        for (let s = 0; s < streakCount; s++) {
          const phase = (sim.engineTime * streakRate + s * (1 / streakCount)) % 1;
          const side = s % 2 === 0 ? -1 : 1;
          const sx = cx + side * (w * 0.22 + phase * w * 0.27);
          const sy = horizonY + 14 + phase * (h - horizonY) * 0.78;
          const len = (22 + sim.currentKmh * 0.28) * (0.65 + phase * 0.85);
          ctx.globalAlpha = Math.sin(phase * Math.PI) * windAlpha;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + side * len * 0.34, sy + len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Step 9 Weather Overlay: Rain streaks + wet splashes + Lightning flash + Night atmosphere
      drawWeatherOverlay(ctx, w, h, horizonY, sim.engineTime, activeWeather, sim.lightningFlash);

      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    mode,
    levelId,
    bikeId,
    onScoreUpdate,
    onLevelComplete,
    spawnBurst,
    spawnFloatText,
    syncWeatherAudio,
    triggerWeatherBanner,
    showCenterAlert,
    showMissionToast,
    triggerCrashVisual,
  ]);

  const toggleSound = () => {
    const nextMuted = !muted;
    sound.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) {
      sound.playTap();
      if (simRef.current.running && !pausedRef.current) {
        syncWeatherAudio(simRef.current.weather, true);
        sound.startEngine(bike.engineProfile);
        if (simRef.current.policeActive) {
          sound.startSiren();
        }
      }
    }
  };

  const handleReturnHome = () => {
    sound.stopAllLoops();
    sound.playTap();
    onHome();
  };

  const isNight = hud.isNight;
  const petrolColor =
    hud.petrol > 45
      ? 'bg-gradient-to-r from-emerald-400 to-green-500'
      : hud.petrol > 20
        ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
        : 'bg-gradient-to-r from-rose-500 to-red-600';

  const claimableMissionsCount = missions ? countClaimableMissions(missions) : 0;

  const weatherBadgeText =
    hud.weather === 'rainy'
      ? 'Rainy +20%'
      : hud.weather === 'night'
        ? 'Night +30%'
        : 'Sunny';

  const gameOverHeadline =
    gameOverReason === 'police'
      ? 'Caught by the Police!'
      : gameOverReason === 'petrol'
        ? 'Out of Petrol!'
        : 'All 3 Hearts Lost!';

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={`relative w-full h-[100dvh] overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing ${
        isNight ? 'bg-[#07142A]' : 'bg-[#7DD3FC]'
      }`}
    >
      {/* Full-Screen Endless Karachi Road Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block touch-none"
        aria-label={mode === 'endless' ? 'Endless Mode gameplay' : `${level.name} gameplay`}
      />

      {/* CRASH RED FLASH OVERLAY (Crisp impact vignette instead of blocking center text!) */}
      {crashFlashKey > 0 && (
        <div
          key={crashFlashKey}
          className="animate-crash-flash pointer-events-none fixed inset-0 z-30 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.18)_20%,rgba(220,38,38,0.72)_100%)]"
          aria-hidden="true"
        />
      )}

      {/* TOP HUD — DEDICATED 4-METRIC ENDLESS HUD OR NORMAL RACE HUD */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 px-2 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-2 bg-gradient-to-b from-slate-950/75 via-slate-950/32 to-transparent">
        <div className="w-full max-w-2xl mx-auto">
          {mode === 'endless' ? (
            <>
              {/* ENDLESS ROW 1: [ SCORE ] [ DISTANCE ] [ COINS ] [ SPEED ] */}
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                <div className="rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 px-1.5 sm:px-2.5 py-1.5 text-center shadow-md">
                  <div className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-slate-300 leading-none">
                    SCORE
                  </div>
                  <div className="font-display text-base sm:text-2xl font-black text-white tabular-nums leading-tight mt-0.5">
                    {hud.score}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/80 backdrop-blur-md border border-cyan-400/40 px-1.5 sm:px-2.5 py-1.5 text-center shadow-md">
                  <div className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-cyan-300 leading-none">
                    DISTANCE
                  </div>
                  <div className="font-display text-base sm:text-2xl font-black text-cyan-200 tabular-nums leading-tight mt-0.5">
                    {hud.distanceMeters}m
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/80 backdrop-blur-md border border-amber-400/45 px-1.5 sm:px-2.5 py-1.5 text-center shadow-md">
                  <div className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300 leading-none">
                    COINS
                  </div>
                  <div className="font-display text-base sm:text-2xl font-black text-yellow-300 tabular-nums leading-tight mt-0.5">
                    {hud.coins}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/80 backdrop-blur-md border border-emerald-400/40 px-1.5 sm:px-2.5 py-1.5 text-center shadow-md">
                  <div className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-emerald-300 leading-none">
                    SPEED
                  </div>
                  <div className="font-display text-sm sm:text-xl font-black text-emerald-200 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                    {hud.speedKmh} <span className="text-[9px] sm:text-[11px] font-extrabold">KM/H</span>
                  </div>
                </div>
              </div>

              {/* ENDLESS ROW 2: Hearts | Endless + Weather + Diamonds Earned | Pause & Sound */}
              <div className="flex items-center justify-between gap-2 mt-1.5">
                <div
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-950/72 backdrop-blur-md border border-white/15 shadow-sm"
                  aria-label={`${hud.hearts} of ${hud.maxHearts} Lives remaining`}
                >
                  {Array.from({ length: hud.maxHearts }).map((_, i) => {
                    const filled = i < hud.hearts;
                    return (
                      <Heart
                        key={i}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-150 ${
                          filled
                            ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_5px_rgba(244,63,94,0.7)]'
                            : 'text-white/45 fill-white/15 scale-90'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/76 backdrop-blur-md border border-cyan-400/35 shadow-sm text-white text-[10px] sm:text-xs font-black">
                  <div className="flex items-center gap-1" aria-label={`Fuel ${hud.petrol}%`}>
                    <Fuel
                      className={`w-3.5 h-3.5 shrink-0 ${
                        hud.petrol <= 20 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
                      }`}
                    />
                    <div className="w-11 sm:w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-150 ${petrolColor}`}
                        style={{ width: `${Math.max(0, Math.min(100, hud.petrol))}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-white/30">·</span>
                  <span className="inline-flex items-center gap-0.5 text-sky-300 tabular-nums">
                    <Gem className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>{hud.endlessDiamonds}</span>
                  </span>
                  <span className="text-white/30">·</span>
                  <span
                    className={`inline-flex items-center gap-0.5 whitespace-nowrap ${
                      hud.weather === 'rainy'
                        ? 'text-sky-300'
                        : hud.weather === 'night'
                          ? 'text-amber-300'
                          : 'text-yellow-300'
                    }`}
                  >
                    {hud.weather === 'rainy' ? (
                      <CloudRain className="w-3 h-3 shrink-0" />
                    ) : hud.weather === 'night' ? (
                      <Moon className="w-3 h-3 shrink-0" />
                    ) : (
                      <Sun className="w-3 h-3 shrink-0" />
                    )}
                    <span>{weatherBadgeText}</span>
                  </span>
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label="Pause Menu"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/25 text-white shadow-md flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
                  >
                    <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/25 text-white shadow-md flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-300" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* ROW 1: LEFT (Compact Level + Weather Pill) | CENTER (Big Bold White Score + SCORE) | RIGHT (Golden Coins Pill) */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {/* LEFT: Compact Level + Weather Pill */}
                <div className="justify-self-start min-w-0 max-w-full">
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-950/72 backdrop-blur-md border border-white/15 shadow-md text-white max-w-[138px] sm:max-w-[210px]">
                    <span className="text-[10px] sm:text-[11px] font-extrabold truncate">
                      {`L${level.id} ${level.shortName}`}
                    </span>
                    <span className="text-white/35 text-[9.5px]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-black whitespace-nowrap shrink-0 ${
                        hud.weather === 'rainy'
                          ? 'text-sky-300'
                          : hud.weather === 'night'
                            ? 'text-amber-300'
                            : 'text-yellow-300'
                      }`}
                    >
                      {hud.weather === 'rainy' ? (
                        <CloudRain className="w-3 h-3 shrink-0" />
                      ) : hud.weather === 'night' ? (
                        <Moon className="w-3 h-3 shrink-0" />
                      ) : (
                        <Sun className="w-3 h-3 shrink-0" />
                      )}
                      <span>{weatherBadgeText}</span>
                    </span>
                  </div>
                </div>

                {/* CENTER: Big Bold White Score + Small SCORE Label */}
                <div className="justify-self-center flex flex-col items-center leading-none px-1">
                  <span
                    className="font-display text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight leading-none [text-shadow:0_2px_0_rgba(0,0,0,0.95),0_4px_12px_rgba(0,0,0,0.7)]"
                    aria-label={`Score ${hud.score}`}
                  >
                    {hud.score}
                  </span>
                  <span className="text-[8.5px] sm:text-[9px] font-black uppercase tracking-[0.2em] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] mt-0.5">
                    SCORE
                  </span>
                </div>

                {/* RIGHT: Premium Golden Coins Pill ("🪙 8") */}
                <div className="justify-self-end">
                  <div
                    className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400 border-2 border-yellow-100 shadow-[0_2px_10px_rgba(245,158,11,0.5),0_2px_0_#B45309] text-amber-950 whitespace-nowrap"
                    aria-label={`${hud.coins} Coins`}
                  >
                    <SpinningCoin3D size="sm" />
                    <span className="text-xs sm:text-sm font-black tabular-nums leading-none">
                      {hud.coins}
                    </span>
                  </div>
                </div>
              </div>

              {/* ROW 2: LEFT (Lives ❤️❤️🤍) | CENTER (⛽ Slim Green Fuel Bar + Distance) | RIGHT (Round Pause & Sound) */}
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 mt-1.5">
                {/* LEFT: Compact Lives Hearts */}
                <div
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-950/65 backdrop-blur-md border border-white/15 shadow-sm"
                  aria-label={`${hud.hearts} of ${hud.maxHearts} Lives remaining`}
                >
                  {Array.from({ length: hud.maxHearts }).map((_, i) => {
                    const filled = i < hud.hearts;
                    return (
                      <Heart
                        key={i}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-150 ${
                          filled
                            ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_5px_rgba(244,63,94,0.7)]'
                            : 'text-white/55 fill-white/15 scale-90'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* CENTER: ⛽ Slim Green Fuel Bar + "171m / 3000m" */}
                <div className="justify-self-center min-w-0 max-w-full">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-full bg-slate-950/68 backdrop-blur-md border border-white/15 shadow-sm text-white">
                    <div className="flex items-center gap-1.5" aria-label={`Fuel ${hud.petrol}%`}>
                      <Fuel
                        className={`w-3.5 h-3.5 shrink-0 ${
                          hud.petrol <= 20 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
                        }`}
                      />
                      <div className="w-14 sm:w-20 h-1.5 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-150 ${petrolColor}`}
                          style={{ width: `${Math.max(0, Math.min(100, hud.petrol))}%` }}
                        />
                      </div>
                    </div>

                    <span className="text-white/25 text-[10px]" aria-hidden="true">
                      ·
                    </span>

                    <div className="flex items-baseline gap-0.5 whitespace-nowrap tabular-nums">
                      <span className="text-[11px] sm:text-xs font-black text-white leading-none">
                        {hud.distanceMeters}m
                      </span>
                      <span className="text-[10px] font-bold text-slate-300 leading-none">
                        /{level.targetMeters}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* RIGHT: Round Compact Pause & Sound Buttons */}
                <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label="Pause Menu"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/25 text-white shadow-md flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
                  >
                    <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/25 text-white shadow-md flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-300" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* RIGHT-EDGE ONLY: Compact Active Power-Up / Police Status Chips (zero left clutter!) */}
          {!gameOverReason &&
            !levelCompleted &&
            (hud.policeActive ||
              hud.shieldSec > 0 ||
              hud.magnetSec > 0 ||
              hud.doubleCoinSec > 0 ||
              hud.nitroSec > 0) && (
              <div className="flex justify-end mt-1.5">
                <div className="flex flex-col items-end gap-1">
                  {hud.policeActive && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-blue-700 text-white border border-white/40 shadow-md text-[10px] font-black tabular-nums whitespace-nowrap">
                      <Siren className="w-3 h-3 text-amber-300 shrink-0" />
                      <span>
                        {hud.policeCoins}/{POLICE_COINS_TO_ESCAPE}
                      </span>
                    </div>
                  )}
                  {hud.shieldSec > 0 && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/95 text-amber-950 border border-yellow-100 shadow-sm text-[10px] font-black tabular-nums whitespace-nowrap">
                      <Shield className="w-3 h-3 shrink-0" />
                      <span>{hud.shieldSec}s</span>
                    </div>
                  )}
                  {hud.magnetSec > 0 && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600/95 text-white border border-sky-200/80 shadow-sm text-[10px] font-black tabular-nums whitespace-nowrap">
                      <Magnet className="w-3 h-3 shrink-0" />
                      <span>{hud.magnetSec}s</span>
                    </div>
                  )}
                  {hud.doubleCoinSec > 0 && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950 border border-yellow-100 shadow-sm text-[10px] font-black tabular-nums whitespace-nowrap">
                      <Coins className="w-3 h-3 shrink-0" />
                      <span>x2 · {hud.doubleCoinSec}s</span>
                    </div>
                  )}
                  {hud.nitroSec > 0 && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-white border border-orange-200 shadow-sm text-[10px] font-black tabular-nums whitespace-nowrap">
                      <Flame className="w-3 h-3 text-yellow-200 shrink-0" />
                      <span>{hud.nitroSec}s</span>
                    </div>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* COMPACT NON-BLOCKING NEAR MISS / EVENT POPUP (1s auto-hide, never blocks road!) */}
      {centerAlert && !gameOverReason && !levelCompleted && !countdownText && (
        <div
          key={centerAlert.id}
          className="animate-center-alert pointer-events-none fixed top-[22%] left-1/2 z-30 max-w-[88vw]"
        >
          <div
            className={`px-3.5 py-1 rounded-full shadow-xl border text-xs sm:text-sm font-black tracking-wide text-center whitespace-nowrap ${
              centerAlert.tone === 'police'
                ? 'bg-gradient-to-r from-rose-600 via-blue-700 to-rose-600 text-white border-white/70'
                : centerAlert.tone === 'sky'
                  ? 'bg-slate-950/85 text-sky-300 border-sky-400/80'
                  : centerAlert.tone === 'green'
                    ? 'bg-emerald-600/95 text-white border-emerald-200'
                    : centerAlert.tone === 'orange'
                      ? 'bg-orange-500/95 text-white border-yellow-200'
                      : centerAlert.tone === 'night'
                        ? 'bg-indigo-950/92 text-amber-200 border-amber-300'
                        : 'bg-amber-400/95 text-slate-950 border-white'
            }`}
          >
            {centerAlert.text}
          </div>
        </div>
      )}

      {/* CRASH BOTTOM BANNER ("Oho! Takra Gaye!" — slides up from bottom, never blocks center!) */}
      {crashBannerVisible && !gameOverReason && !levelCompleted && (
        <div className="animate-bottom-crash pointer-events-none fixed bottom-[18%] left-1/2 z-30">
          <div className="px-5 py-2 rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-rose-600 text-white border-2 border-yellow-200 shadow-[0_6px_20px_rgba(220,38,38,0.55)] text-sm sm:text-base font-black tracking-wide whitespace-nowrap">
            Oops! You Crashed!
          </div>
        </div>
      )}

      {/* 3, 2, 1, GO! BIG ANIMATED RACE START COUNTDOWN */}
      {countdownText && !gameOverReason && !levelCompleted && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-6">
          <div className="animate-logo-pop mb-3 px-4 py-1 rounded-full bg-slate-950/80 border-2 border-[#22C55E] shadow-md">
            <span className="font-display font-black uppercase tracking-wider text-sm sm:text-base text-white">
              KARACHI BIKE RUNNER
            </span>
          </div>
          <div
            key={countdownText}
            className={`animate-countdown-pop font-display font-black uppercase tracking-tight leading-none ${
              countdownText === 'GO!'
                ? 'text-[clamp(5.2rem,24vw,8.5rem)] text-[#22C55E] logo-stroke-white'
                : 'text-[clamp(5.5rem,26vw,9rem)] text-[#FACC15] logo-stroke-green'
            }`}
          >
            {countdownText}
          </div>
        </div>
      )}

      {/* FIRST-GAME SUBTLE HINT: "Swipe to Move" (fades out after first swipe) */}
      {showSwipeHint && !countdownText && !gameOverReason && !levelCompleted && (
        <div className="pointer-events-none fixed bottom-24 left-0 right-0 z-20 flex justify-center px-4">
          <div className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold tracking-wide shadow-lg border border-white/30 bg-slate-950/70 text-white backdrop-blur-xs flex items-center gap-2 animate-bounce">
            <Move className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Swipe to Move</span>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Compact Round Missions Icon (away from top HUD) + Translucent JUMP / DUCK Stack */}
      {!gameOverReason && !levelCompleted && !isPaused && !missionsOpen && (
        <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-3 sm:left-5 z-20 flex flex-col items-start gap-2.5">
          {/* Compact Round 🎯 Missions Button + Auto-hiding 2s Toast */}
          <div className="flex items-center gap-2">
            {missions && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={openInGameMissions}
                aria-label="Open Missions"
                className="relative w-10 h-10 rounded-full bg-black/50 hover:bg-black/68 border border-amber-300/60 text-amber-300 backdrop-blur-[3px] shadow-md flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
              >
                <Target className="w-4 h-4 shrink-0" />
                {claimableMissionsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                    {claimableMissionsCount}
                  </span>
                )}
              </button>
            )}
            {missionToast && (
              <div
                key={missionToast.id}
                className="animate-mission-toast pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/85 border border-amber-400/70 text-amber-200 text-[10px] sm:text-[11px] font-black shadow-lg tabular-nums whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>{missionToast.text}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerJump();
            }}
            aria-label="Jump Bike"
            className="thumb-btn w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-black/42 hover:bg-black/58 border border-white/25 text-white backdrop-blur-[2px] shadow-md flex flex-col items-center justify-center cursor-pointer"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.6]" />
            <span className="text-[8.5px] font-black uppercase leading-none mt-0.5 tracking-wide">
              JUMP
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerDownStart();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              triggerDownEnd();
            }}
            onPointerCancel={triggerDownEnd}
            onPointerLeave={triggerDownEnd}
            aria-label="Duck Bike"
            className="thumb-btn w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-black/42 hover:bg-black/58 border border-white/25 text-white backdrop-blur-[2px] shadow-md flex flex-col items-center justify-center cursor-pointer"
          >
            <ArrowDown className="w-5 h-5 stroke-[2.6]" />
            <span className="text-[8.5px] font-black uppercase leading-none mt-0.5 tracking-wide">
              DUCK
            </span>
          </button>
        </div>
      )}

      {/* BOTTOM-CENTER: 4-LANE INDICATOR (● ● ● ○ — Active lane glows golden!) */}
      {!gameOverReason && !levelCompleted && !isPaused && !missionsOpen && (
        <div
          className="pointer-events-none fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20"
          aria-label={`Lane ${hud.activeLane + 1} of 4`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/62 backdrop-blur-md border border-white/15 shadow-lg">
            {ALL_LANES.map((laneIdx) => {
              const isActive = hud.activeLane === laneIdx;
              return (
                <span
                  key={laneIdx}
                  className={`block rounded-full transition-all duration-150 ${
                    isActive
                      ? 'w-3 h-3 bg-amber-400 ring-2 ring-yellow-200/90 shadow-[0_0_10px_rgba(251,191,36,0.95)] scale-110'
                      : 'w-2 h-2 bg-white/35'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT STACK: BIG ORANGE HORN BUTTON + COMPACT BLACK SPEED PILL BELOW */}
      <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-3 sm:right-5 z-20 flex flex-col items-end gap-2.5 pointer-events-none">
        {!gameOverReason && !levelCompleted && !isPaused && !missionsOpen && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={triggerHorn}
            disabled={hud.hornCooldownSec > 0 || Boolean(countdownText)}
            aria-label="Bike Horn - BEEP BEEP!"
            className={`pointer-events-auto thumb-btn relative w-[72px] h-[72px] rounded-full border-2 flex flex-col items-center justify-center overflow-hidden cursor-pointer ${
              hud.hornCooldownSec > 0
                ? 'bg-slate-800/85 border-white/30 text-slate-300 cursor-not-allowed shadow-md'
                : 'bg-gradient-to-b from-amber-300 via-orange-500 to-orange-600 hover:brightness-110 border-yellow-100 text-white shadow-[0_0_24px_rgba(249,115,22,0.65),0_4px_0_#9A3412]'
            }`}
          >
            {hud.hornCooldownPct > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-slate-950/55 transition-[height] duration-100"
                style={{ height: `${hud.hornCooldownPct}%` }}
                aria-hidden="true"
              />
            )}
            <Megaphone className="relative z-10 w-6 h-6 stroke-[2.5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
            <span className="relative z-10 text-[10px] font-black tracking-wide leading-none mt-0.5 tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
              {hud.hornCooldownSec > 0 ? `${hud.hornCooldownSec}s` : 'HORN'}
            </span>
          </button>
        )}

        {/* Compact Black Speed Pill ("33km/h") */}
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/78 backdrop-blur-md border border-white/20 shadow-lg text-white whitespace-nowrap"
          aria-label={`Current speed ${hud.speedKmh} kilometers per hour`}
        >
          <Gauge className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
            SPEED
          </span>
          <span className="text-xs sm:text-sm font-black text-white tabular-nums leading-none">
            {hud.speedKmh}km/h
          </span>
        </div>
      </div>

      {/* IN-GAME MISSIONS MODAL (Opened by tapping top-left 🎯 Missions icon) */}
      {missionsOpen && missions && onClaimDailyMission && onClaimWeeklyMission && (
        <MissionsModal
          missions={missions}
          walletCoins={rewards?.walletCoins ?? hud.coins}
          onClaimDailyMission={onClaimDailyMission}
          onClaimWeeklyMission={onClaimWeeklyMission}
          onTriggerConfetti={() => setConfettiKey((k) => k + 1)}
          onClose={closeInGameMissions}
        />
      )}

      {/* PAUSE MENU + LIVE WEATHER SWITCHER */}
      {isPaused && !gameOverReason && !levelCompleted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-menu-title"
        >
          <div className="w-full max-w-xs sm:max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center text-slate-900">
            <h2
              id="pause-menu-title"
              className="font-display font-black text-3xl sm:text-4xl uppercase text-slate-900 tracking-tight leading-none"
            >
              GAME PAUSED
            </h2>
            <p className="text-xs font-bold text-slate-500 mt-1">
              Change Weather or Resume Race
            </p>

            {/* Step 9: Change Weather Directly Inside Pause Menu */}
            <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/90">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-600 mb-2">
                Change Weather
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleChangeWeatherInGame('sunny')}
                  className={`min-h-[54px] px-1.5 py-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                    hud.weather === 'sunny'
                      ? 'bg-amber-400 text-slate-950 border-amber-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  <Sun className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-black leading-none">SUNNY</span>
                  <span className="text-[9px] font-bold opacity-80 leading-none">Normal</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChangeWeatherInGame('rainy')}
                  className={`min-h-[54px] px-1.5 py-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                    hud.weather === 'rainy'
                      ? 'bg-sky-600 text-white border-sky-800 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  <CloudRain className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-black leading-none">RAINY</span>
                  <span className="text-[9px] font-bold opacity-85 leading-none">+20% Coins</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChangeWeatherInGame('night')}
                  className={`min-h-[54px] px-1.5 py-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                    hud.weather === 'night'
                      ? 'bg-[#0F244A] text-amber-200 border-indigo-950 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                  }`}
                >
                  <Moon className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-black leading-none">NIGHT</span>
                  <span className="text-[9px] font-bold opacity-85 leading-none">+30% Score</span>
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="btn-3d-green w-full min-h-[54px] px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>RESUME</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  resetRun();
                }}
                className="btn-3d-yellow w-full min-h-[48px] px-6 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-900 font-extrabold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 stroke-[2.6]" />
                <span>RESTART</span>
              </button>

              <button
                type="button"
                onClick={handleReturnHome}
                className="btn-3d-white w-full min-h-[48px] px-6 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-200 font-bold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Home className="w-4 h-4 text-slate-700" />
                <span>HOME</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEVEL COMPLETE MODAL ("Level X Complete! Mubarak Ho") */}
      {levelCompleted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-complete-title"
        >
          <div className="w-full max-w-xs sm:max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center text-slate-900">
            <div className="w-14 h-14 mx-auto mb-2 rounded-full bg-emerald-100 text-[#16A34A] flex items-center justify-center">
              {level.id === 5 ? (
                <Crown className="w-8 h-8 text-amber-500 fill-amber-400" />
              ) : (
                <Sparkles className="w-8 h-8" />
              )}
            </div>

            <h2
              id="level-complete-title"
              className="font-display font-black text-3xl sm:text-4xl uppercase text-[#15803D] tracking-tight leading-tight text-balance"
            >
              Level {level.id} Complete! Congratulations
            </h2>

            <p className="text-sm font-extrabold text-amber-700 mt-2">{level.unlockNotice}</p>

            <div className="mt-4 py-3.5 px-4 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Score</div>
                <div className="text-base font-black text-slate-900 tabular-nums">{hud.score}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Coins</div>
                <div className="text-base font-black text-amber-600 tabular-nums">{hud.coins}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Distance</div>
                <div className="text-base font-black text-emerald-700 tabular-nums">
                  {hud.distanceMeters}m
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {level.id < 5 ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onNextLevel(level.id + 1);
                  }}
                  className="btn-3d-green w-full min-h-[54px] px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>NEXT LEVEL</span>
                  <ChevronRight className="w-6 h-6 stroke-[2.8]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onLaunchEndless();
                  }}
                  className="w-full min-h-[54px] px-6 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-[0_5px_0_#075985] font-extrabold text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <InfinityIcon className="w-5 h-5" />
                  <span>PLAY ENDLESS MODE</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.stopAllLoops();
                  sound.playTap();
                  onOpenGarage();
                }}
                className="btn-3d-yellow w-full min-h-[48px] px-6 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-900 font-extrabold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Bike className="w-5 h-5 text-amber-900" />
                <span>SELECT NEW BIKE</span>
              </button>

              <button
                type="button"
                onClick={handleReturnHome}
                className="btn-3d-white w-full min-h-[48px] px-6 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-200 font-bold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Home className="w-5 h-5 text-slate-700" />
                <span>HOME</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED ENDLESS MODE GAME OVER SCREEN */}
      {gameOverReason && !levelCompleted && mode === 'endless' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-over-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#0A1020] to-[#050812] p-5 shadow-[0_0_50px_rgba(56,189,248,0.28)] border-2 border-cyan-400/60 text-center text-white">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-[10px] font-black uppercase tracking-[0.18em]">
              <InfinityIcon className="w-3.5 h-3.5" />
              <span>ENDLESS MODE</span>
            </div>

            <h2
              id="game-over-title"
              className={`mt-2 font-display font-black text-3xl sm:text-4xl uppercase tracking-tight leading-tight ${
                gameOverReason === 'petrol'
                  ? 'text-amber-400 drop-shadow-[0_3px_12px_rgba(251,191,36,0.45)]'
                  : 'text-rose-500 drop-shadow-[0_3px_12px_rgba(244,63,94,0.45)]'
              }`}
            >
              {gameOverReason === 'petrol' ? 'OUT OF FUEL!' : 'ALL 3 HEARTS LOST!'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm font-bold text-slate-300 leading-snug px-1">
              {gameOverReason === 'petrol'
                ? 'Your fuel is finished. Collect fuel to go further next time.'
                : 'You crashed 3 times. Drive carefully next time.'}
            </p>

            {/* 4 Core Endless Stats: SCORE | DISTANCE | COINS | DIAMONDS */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-900/95 border border-white/15 py-2.5 px-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  SCORE
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-white tabular-nums leading-tight mt-0.5">
                  {hud.score.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/95 border border-cyan-400/40 py-2.5 px-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                  DISTANCE
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-cyan-200 tabular-nums leading-tight mt-0.5">
                  {hud.distanceMeters.toLocaleString()}m
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/95 border border-amber-400/40 py-2.5 px-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  COINS
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-yellow-300 tabular-nums leading-tight mt-0.5">
                  {hud.coins.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/95 border border-sky-400/45 py-2.5 px-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  DIAMONDS
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-sky-200 tabular-nums leading-tight mt-0.5 inline-flex items-center justify-center gap-1">
                  <span>💎</span>
                  <span>{hud.endlessDiamonds}</span>
                </div>
              </div>
            </div>

            {/* BEST SCORE (DISTANCE) BANNER + SAVED TO LEADERBOARD */}
            <div className="mt-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/20 border border-amber-400/60 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-400 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-200">
                    BEST SCORE
                  </div>
                  <div className="font-display font-black text-xl sm:text-2xl text-yellow-300 tabular-nums leading-none">
                    {Math.max(bestEndlessDistance, hud.distanceMeters).toLocaleString()}m
                  </div>
                </div>
              </div>
              {isNewBest ? (
                <span className="px-2.5 py-1 rounded-full bg-yellow-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  NEW BEST!
                </span>
              ) : (
                <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wide">
                  Leaderboard Saved ✓
                </span>
              )}
            </div>

            {/* PRIMARY 2 BUTTONS: [ 🔄 DOBARA KHELO ] [ 🏠 MAIN MENU ] */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  resetRun();
                }}
                className="btn-3d-green min-h-[52px] px-3 rounded-2xl bg-gradient-to-b from-[#22C55E] to-[#15803D] hover:brightness-110 border border-[#86EFAC] text-white font-display font-black text-base sm:text-lg uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8] shrink-0" />
                <span>PLAY AGAIN</span>
              </button>

              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[52px] px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-500 text-white shadow-[0_4px_0_#1E293B] active:translate-y-[2px] font-display font-black text-base sm:text-lg uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
              >
                <Home className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span>MAIN MENU</span>
              </button>
            </div>

            {/* LEADERBOARD BUTTON */}
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setGameOverSubModal('leaderboard');
              }}
              className="mt-2.5 w-full min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition shadow"
            >
              <BarChart3 className="w-4 h-4 text-amber-950 shrink-0" />
              <span>LEADERBOARD</span>
            </button>
          </div>
        </div>
      )}

      {/* NORMAL RACE GAME OVER SCREEN (UNTOUCHED!) */}
      {gameOverReason && !levelCompleted && mode === 'level' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-over-title"
        >
          <div className="w-full max-w-xs sm:max-w-sm rounded-3xl bg-white p-5 shadow-2xl border border-slate-100 text-center text-slate-900">
            <h2
              id="game-over-title"
              className="font-display font-black text-4xl sm:text-5xl uppercase text-rose-600 tracking-tight leading-none"
            >
              GAME OVER
            </h2>
            <p className="text-sm font-black text-[#15803D] mt-1">Play Again?</p>
            <p
              className={`text-xs font-extrabold mt-0.5 ${
                gameOverReason === 'police' ? 'text-blue-700' : 'text-slate-500'
              }`}
            >
              {gameOverHeadline}
            </p>

            {/* Score, Coins, Distance, Best Score */}
            <div className="mt-3 py-3 px-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Score
              </div>
              <div className="font-display font-black text-5xl text-slate-900 tabular-nums leading-none mt-0.5">
                {hud.score}
              </div>

              {isNewBest && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>New Best Score!</span>
                </div>
              )}

              <div className="mt-2.5 pt-2.5 border-t border-slate-200 grid grid-cols-4 gap-1.5 text-center">
                <div>
                  <div className="text-[10px] font-semibold text-slate-500">Coins</div>
                  <div className="text-xs sm:text-sm font-black text-amber-600 tabular-nums">
                    {hud.coins}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-500">Distance</div>
                  <div className="text-xs sm:text-sm font-black text-slate-900 tabular-nums">
                    {hud.distanceMeters}m
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-500">Power-Ups</div>
                  <div className="text-xs sm:text-sm font-black text-blue-600 tabular-nums">
                    {hud.powerUpsUsed}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-500">Best</div>
                  <div className="text-xs sm:text-sm font-black text-emerald-700 tabular-nums">
                    {Math.max(highScore, hud.score)}
                  </div>
                </div>
              </div>
            </div>

            {/* PUBG / Free Fire Rank Card on Game Over */}
            {(() => {
              const rankInfo = getRankProgress(rankTotalScore);
              return (
                <div
                  className={`mt-2.5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white px-3 py-2 border ${rankInfo.current.borderColor} flex items-center gap-2.5 text-left`}
                >
                  <RankBadge rankId={rankInfo.current.id} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] sm:text-xs font-black leading-snug text-white">
                      {rankInfo.isMaxRank
                        ? `Your Rank: ${rankInfo.displayName} - Highest Rank!`
                        : `Your Rank: ${rankInfo.displayName} - ${rankInfo.remainingToNext.toLocaleString()} Score Remaining To Reach ${rankInfo.next!.name}`}
                    </div>
                    <div className="mt-1 w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${rankInfo.current.barGradient}`}
                        style={{ width: `${rankInfo.progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {shareToast && (
              <div className="mt-2 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-1 px-2.5">
                WhatsApp message copied & ready to share!
              </div>
            )}

            <div className="mt-3.5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  resetRun();
                }}
                className="btn-3d-green w-full min-h-[50px] px-5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5 stroke-[2.6]" />
                <span>RESTART</span>
              </button>

              {/* WhatsApp Share + Spin Wheel Row */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `I scored ${hud.score} in Karachi Bike Runner! Can you beat my score?`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    sound.playTap();
                    const msg = `I scored ${hud.score} in Karachi Bike Runner! Can you beat my score?`;
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                      navigator.clipboard.writeText(msg).catch(() => {});
                    }
                    setShareToast(true);
                    window.setTimeout(() => setShareToast(false), 2600);
                  }}
                  className="min-h-[46px] px-3 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-[0_4px_0_#15803D] active:translate-y-[2px] font-extrabold text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>SHARE</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setGameOverSubModal('spin');
                  }}
                  className="min-h-[46px] px-3 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] hover:from-[#6D28D9] hover:to-[#DB2777] text-white shadow-[0_4px_0_#6B21A8] active:translate-y-[2px] font-extrabold text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
                >
                  <Disc3 className="w-4 h-4 shrink-0 text-amber-200" />
                  <span>SPIN WHEEL</span>
                </button>
              </div>

              {/* Leaderboard + Home Row */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setGameOverSubModal('leaderboard');
                  }}
                  className="btn-3d-yellow min-h-[46px] px-3 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-900 font-extrabold text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <BarChart3 className="w-4 h-4 shrink-0 text-amber-900" />
                  <span>LEADERBOARD</span>
                </button>

                <button
                  type="button"
                  onClick={handleReturnHome}
                  className="btn-3d-white min-h-[46px] px-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-200 font-bold text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Home className="w-4 h-4 shrink-0 text-slate-700" />
                  <span>HOME</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confetti overlay for Spin Wheel wins from Game Over */}
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Real Connected Leaderboard Modal (Mission Leaderboard + Endless Leaderboard) */}
      {gameOverSubModal === 'leaderboard' && (
        <LeaderboardModal
          currentUserUid={currentUserUid}
          currentPlayerName={riderName || 'Guest Rider'}
          currentPlayerFlag={riderFlag}
          currentIsGuest={currentIsGuest}
          currentMissionsCompleted={totalMissionsCompleted}
          currentEndlessDistance={Math.max(
            bestEndlessDistance,
            mode === 'endless' ? hud.distanceMeters : 0
          )}
          currentTotalScore={rankTotalScore}
          currentPhotoUrl={riderPhotoUrl}
          currentEquippedFrame={equippedFrame}
          currentEquippedTitleId={equippedTitleId}
          initialTab={mode === 'endless' ? 'endless' : 'mission'}
          onClose={() => setGameOverSubModal(null)}
        />
      )}

      {/* Embedded Spin Wheel Modal from Game Over */}
      {gameOverSubModal === 'spin' && rewards && onSpinStarted && onSpinWon && (
        <SpinWheelModal
          rewards={rewards}
          onSpinStarted={onSpinStarted}
          onSpinWon={onSpinWon}
          onTriggerConfetti={() => setConfettiKey((k) => k + 1)}
          onClose={() => setGameOverSubModal(null)}
        />
      )}
    </div>
  );
};
