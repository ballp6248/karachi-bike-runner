import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  HelpCircle,
  Trophy,
  X,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Infinity as InfinityIcon,
  Lock,
  Crown,
  Gift,
  Target,
  Sun,
  CloudRain,
  Moon,
  ShoppingCart,
  Settings,
  Volume2,
  VolumeX,
  LogOut,
  Cloud,
  CloudOff,
  User as UserIcon,
  Bike,
  Bell,
  Mail,
  Users,
  RefreshCw,
  ChevronRight,
  Fuel,
  Gem,
  Check,
  Sparkles,
  Award,
  Medal,
  Disc,
  Shield,
  CreditCard,
} from 'lucide-react';
import { BikeId, GarageBikeId, WeatherType, getBikeConfig, normalizeBikeId } from '../game/config';
import { drawHomeScene } from '../game/drawKarachi';
import { sound } from '../game/sound';
import {
  DailyRewardSpec,
  RewardsState,
  SpinSegment,
  getDailyRewardStatus,
  getFreeSpinStatus,
} from '../game/rewards';
import {
  DailyMissionWithProgress,
  MissionsState,
  WeeklyMissionWithProgress,
  countClaimableMissions,
} from '../game/missions';
import { BikeSkinId, PowerUpShopItem, ShopState } from '../game/shop';
import { RANK_TIERS, RankState, getRankProgress } from '../game/rank';
import {
  AchievementProgressItem,
  AchievementsState,
  EquippedTitleId,
  countUnclaimedAchievements,
} from '../game/achievements';
import {
  BattlePassState,
  BpHelmetId,
  BpJacketId,
  BpTrailId,
  CharacterSkinId,
  RpMissionWithProgress,
  SEASON_TOTAL_DIAMONDS,
  countClaimableBpRewards,
  evaluateRpMissions,
  getBpLevelInfo,
  getSeasonDaysRemaining,
} from '../game/battlePass';
import { PlayerProfileState } from '../game/cloudSave';
import { DailyRewardModal } from './DailyRewardModal';
import { SpinWheelModal } from './SpinWheelModal';
import { MissionsModal } from './MissionsModal';
import { ShopModal } from './ShopModal';
import { RankRoadmapModal } from './RankModals';
import { AchievementsModal } from './AchievementsModal';
import { BattlePassModal } from './BattlePassModal';
import { LoginModal } from './LoginModal';
import { ProfileAndGarageModal } from './ProfileAndGarageModal';
import { LeaderboardModal } from './LeaderboardModal';
import { FriendsModal } from './FriendsModal';
import { WeeklyTournamentModal } from './WeeklyTournamentModal';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { TitleBadge } from './TitleBadge';
import { ConfettiBurst } from './ConfettiBurst';
import { PWAInstallButton } from './PWAInstallButton';
import { AnimatedCoinsValue, SpinningCoin3D } from './CoinEffects';
import { ProfileFrameId } from '../game/rank';
import { ConquerorSlotRecord } from '../game/conquerorSeason';
import { WeeklyTournamentEntry } from '../game/weeklyTournament';
import {
  BikeCustomConfig,
  BikeCustomCurrency,
  BikeCustomState,
  getBikeCustomForBike,
} from '../game/bikeCustom';
import {
  FriendListItem,
  IncomingRaceInvite,
  SyncRiderProfileInput,
  ensureAndSyncRiderProfile,
  generateCandidateInviteCode,
  setRiderPresence,
  subscribeIncomingRaceInvites,
  subscribeMyFriends,
} from '../game/friends';
import {
  AdminGiftResult,
  isDeveloperAdmin,
  verifyAdminResetPassword,
} from '../game/adminReset';
import { AdBanner } from './AdBanner';
import { RewardedVideoAdModal } from './RewardedVideoAdModal';
import { DiamondShopModal } from './DiamondShopModal';
import { AdminPaymentRequestsView } from './AdminPaymentRequestsView';
import {
  DiamondPaymentRequestRecord,
  DiamondShopPack,
  fetchAdminPaymentRequests,
  getAdminLastSeenPaymentMs,
  setAdminLastSeenPaymentMs,
  subscribeAdminPaymentRequests,
} from '../game/diamondShop';

interface HomeScreenProps {
  onStartDirectGame: () => void;
  onStartDirectEndless: () => void;
  onPlayLevels: () => void;
  onPlayEndless: () => void;
  playerLevel: number;
  highScore: number;
  bestEndlessDistance: number;
  totalMissionsCompleted: number;
  endlessUnlocked: boolean;
  rewards: RewardsState;
  missions: MissionsState;
  shop: ShopState;
  rank: RankState;
  conquerorSlots: ConquerorSlotRecord[];
  achievements: AchievementsState;
  battlePass: BattlePassState;
  profile: PlayerProfileState;
  cloudSyncStatus: 'synced' | 'syncing' | 'offline' | 'guest';
  welcomeBanner: string | null;
  selectedBike: BikeId;
  maxCompletedLevel: number;
  selectedWeather: WeatherType;
  onSelectWeather: (weather: WeatherType) => void;
  onSelectBike: (bikeId: BikeId) => void;
  onMarkShopVisited: () => void;
  onBuyShopBike: (bikeId: BikeId, price: number) => boolean;
  onBuyShopSkin: (skinId: BikeSkinId, price: number) => boolean;
  onEquipShopSkin: (skinId: BikeSkinId) => void;
  onEquipBpHelmet: (helmetId: BpHelmetId) => void;
  onBuyCollectionHelmet: (helmetId: BpHelmetId) => boolean;
  onEquipBpJacket: (jacketId: BpJacketId) => void;
  onBuyCollectionJacket: (jacketId: BpJacketId) => boolean;
  onEquipCharacterSkin: (skinId: CharacterSkinId) => void;
  onBuyCollectionCharacterSkin: (skinId: CharacterSkinId) => boolean;
  onEquipBpTrail: (trailId: BpTrailId) => void;
  onBuyCollectionTrail: (trailId: BpTrailId) => boolean;
  onEquipProfileFrame: (frameId: ProfileFrameId) => void;
  onBuyShopPowerUp: (item: PowerUpShopItem, qty: number) => boolean;
  onBuyStarterPack: () => boolean;
  onBuyLuckyBox: () => { ok: boolean; prizeTitle: string; prizeSubtitle: string; wonCoins?: boolean };
  onClaimAchievement: (item: AchievementProgressItem) => void;
  onApplyTitle: (titleId: EquippedTitleId | null) => void;
  bikeCustomState: BikeCustomState;
  onBuyBikeCustomOption: (optionKey: string, price: number, currency: BikeCustomCurrency) => boolean;
  onSaveBikeCustom: (bikeId: BikeId, config: BikeCustomConfig) => void;
  lastWeekWinnerName: string | null;
  tournamentEntries: WeeklyTournamentEntry[];
  tournamentLoading: boolean;
  tournamentError: string | null;
  onTournamentWeekChanged?: (weekId: string) => void;
  onBuyPremiumPass: (with25Levels?: boolean, payWithDiamonds?: boolean) => boolean;
  onGooglePlayDiamondsPurchased: (pack: DiamondShopPack) => Promise<void>;
  onGooglePlayRoyalPassPurchased: (with25Levels: boolean) => Promise<void>;
  onEarlyUnlockMythicSuit: () => boolean;
  onClaimBpReward: (level: number, track: 'free' | 'premium') => {
    ok: boolean;
    rewardTitle: string;
    isCoins: boolean;
  };
  onClaimAllBpRewards: () => {
    count: number;
    totalCoins: number;
    unlockedBikes: string[];
  };
  onClaimRpMission: (mission: RpMissionWithProgress) => boolean;
  onFirebaseAuthSuccess: (user: {
    uid: string;
    name: string;
    email: string;
    photoUrl: string;
    provider: 'google' | 'facebook';
  }) => Promise<void>;
  onContinueAsGuest: (name: string, flag: string) => void | Promise<void>;
  onUpdateProfile: (name: string, flag: string, photoUrl?: string) => void;
  onLogoutFirebase: () => Promise<void>;
  onAdminReset?: () => Promise<void>;
  onAdminGift?: (playerUid: string, diamondAmount: number) => Promise<AdminGiftResult>;
  onAdminPaymentApproved?: (result: AdminGiftResult) => void;
  shouldAutoShowDaily: boolean;
  onDailyAutoShown: () => void;
  onClaimDaily: (spec: DailyRewardSpec, todayKey: string) => void;
  onSpinStarted: (mode: 'free' | 'coins' | 'diamonds') => boolean;
  onSpinWon: (segment: SpinSegment) => string;
  onClaimDailyMission: (mission: DailyMissionWithProgress) => void;
  onClaimWeeklyMission: (mission: WeeklyMissionWithProgress) => void;
  onRewardedDiamondAdEarned: () => void;
}

interface MailItem {
  id: string;
  title: string;
  sender: string;
  time: string;
  body: string;
  badge: string;
  unread: boolean;
}

const INITIAL_MAILS: MailItem[] = [
  {
    id: 'mail-s1-launch',
    title: 'Season 1: King of Karachi Live!',
    sender: 'Karachi HQ',
    time: 'Today',
    body: '2-Month Royal Pass Season is live with 100 RP Levels, VALKYRIE S-Class King Bike, 36,100 Premium Coins, and 300 💎 Premium Diamonds. Complete missions to level up your RP!',
    badge: 'SEASON 1',
    unread: true,
  },
  {
    id: 'mail-diamond-premium',
    title: 'Premium Royal Pass: 300 💎 Inside!',
    sender: 'Royal Vault',
    time: 'New',
    body: 'Unlock Premium Royal Pass for 300 Diamonds to earn 300 💎 across 6 milestone levels, 36,100 Coins, and 18 exclusive bikes, skins & gear over the full 2-Month Season!',
    badge: 'DIAMONDS',
    unread: true,
  },
];

/**
 * Custom 24K FULL GOLDEN Helmet SVG for Season 2 RP 25 (Zero Red Helmet — Gleaming Gold + Golden Visor + "KING" on back)
 */
const Season2GoldenHelmetArtwork: React.FC = () => (
  <svg viewBox="0 0 72 72" className="w-12 h-12 drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]">
    <defs>
      <linearGradient id="s2GoldShell" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="32%" stopColor="#FACC15" />
        <stop offset="68%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
      <linearGradient id="s2GoldVisor" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#FDE047" />
      </linearGradient>
    </defs>
    {/* Golden aura ring */}
    <circle cx="36" cy="36" r="33" fill="rgba(250,204,21,0.14)" stroke="#FACC15" strokeWidth="1.4" strokeOpacity="0.6" />
    {/* Crown crest on top */}
    <path d="M24 17 L28 10 L36 15 L44 10 L48 17 Z" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
    {/* Full Golden Helmet Dome */}
    <path
      d="M14 40 C14 22 25 14 38 14 C52 14 60 24 60 39 C60 49 54 57 44 58 L24 58 C17 57 14 49 14 40 Z"
      fill="url(#s2GoldShell)"
      stroke="#FEF9C3"
      strokeWidth="1.8"
    />
    {/* Specular gleam highlight */}
    <path d="M22 22 C28 17 38 16 47 20" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    {/* Gleaming Golden Visor (Right front) */}
    <path
      d="M39 27 L58 29 C59 35 58 41 54 44 L39 42 C37 37 37 31 39 27 Z"
      fill="url(#s2GoldVisor)"
      stroke="#FEF9C3"
      strokeWidth="1.4"
    />
    {/* Visor reflection shine */}
    <line x1="43" y1="30" x2="53" y2="33" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
    {/* "KING" boldly inscribed on back shell */}
    <rect x="16.5" y="34" width="19" height="10" rx="2.5" fill="#451A03" fillOpacity="0.82" stroke="#FEF08A" strokeWidth="0.9" />
    <text
      x="26"
      y="41.4"
      textAnchor="middle"
      fill="#FEF08A"
      fontSize="6.6"
      fontWeight="900"
      fontFamily="sans-serif"
      letterSpacing="0.5"
    >
      KING
    </text>
    {/* Chin guard trim */}
    <path d="M26 53 L50 53" stroke="#FEF9C3" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
  </svg>
);

const Season2GoldenIconArtwork: React.FC<{ kind: 'suit' | 'bike' | 'helmet' | 'trail' }> = ({ kind }) => {
  if (kind === 'helmet') return <Season2GoldenHelmetArtwork />;

  if (kind === 'suit') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]">
        <defs>
          <linearGradient id="s2SuitGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <path d="M20 14 L32 20 L44 14 L54 24 L48 34 L44 30 L44 54 L20 54 L20 30 L16 34 L10 24 Z" fill="url(#s2SuitGold)" stroke="#FEF9C3" strokeWidth="1.8" />
        <path d="M25 14 L32 22 L39 14" fill="none" stroke="#451A03" strokeWidth="2.4" />
        <path d="M26 32 L32 27 L38 32 L35 40 L29 40 Z" fill="#451A03" stroke="#FEF08A" strokeWidth="1.2" />
      </svg>
    );
  }

  if (kind === 'bike') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]">
        <defs>
          <linearGradient id="s2BikeGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="44" r="9" fill="#1C1917" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="48" cy="44" r="9" fill="#1C1917" stroke="#FACC15" strokeWidth="2.5" />
        <path d="M14 31 L30 33 L42 22 L54 27 L46 41 L28 41 Z" fill="url(#s2BikeGold)" stroke="#FEF9C3" strokeWidth="1.6" />
        <circle cx="53" cy="27" r="3" fill="#FEF9C3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]">
      <defs>
        <linearGradient id="s2TrailGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path d="M32 8 C42 20 50 28 48 42 C46 52 38 56 32 56 C22 56 16 48 16 39 C16 30 24 22 25 14 C28 18 30 20 32 8 Z" fill="url(#s2TrailGold)" stroke="#FEF9C3" strokeWidth="1.6" />
      <path d="M32 26 C37 33 40 38 38 45 C36 50 32 51 28 49 C25 46 25 38 32 26 Z" fill="#FEF9C3" />
    </svg>
  );
};

const SEASON_2_PREVIEW_ITEMS: {
  kind: 'helmet' | 'suit' | 'bike' | 'trail';
  name: string;
  tier: string;
  desc: string;
}[] = [
  {
    kind: 'helmet',
    name: 'FULL GOLDEN "KING" HELMET',
    tier: 'RP 25 · FULL GOLDEN HELMET',
    desc: '24K Shining Full Golden Helmet, Golden Visor, and "KING" inscribed on the back!',
  },
  {
    kind: 'suit',
    name: 'GOLDEN KING MYTHIC SUIT',
    tier: 'RP 100 · MYTHIC GOLDEN OUTFIT',
    desc: 'Pure 24K Gold embroidered rider suit with gleaming royal golden shine.',
  },
  {
    kind: 'bike',
    name: 'S2 SOVEREIGN GOLDEN BIKE',
    tier: 'RP 100 · MYTHIC S+ GOLD BIKE',
    desc: 'Full liquid-gold superbike chassis with twin golden flame exhaust.',
  },
  {
    kind: 'trail',
    name: 'GOLDEN DRAGON FLAME TRAIL',
    tier: 'RP 75 · LEGENDARY GOLDEN TRAIL',
    desc: 'Molten 24K gold sparks streaming behind both wheels across Karachi.',
  },
];

type ActiveModalType =
  | 'how'
  | 'score'
  | 'endless-locked'
  | 'daily'
  | 'spin'
  | 'missions'
  | 'shop'
  | 'rank'
  | 'achievements'
  | 'battlepass'
  | 'settings'
  | 'login'
  | 'profile'
  | 'mail'
  | 'notifications'
  | 'friends'
  | 'leaderboard'
  | 'tournament'
  | 'season2'
  | 'diamonds'
  | 'game-setup'
  | null;

const RACE_SETUP_BIKE_IDS: GarageBikeId[] = [
  'fzn-turbo',
  'aura',
  'valkyrie',
  'golden-aura',
];

function getBikeUnlockGuide(bikeId: GarageBikeId): { short: string; full: string } {
  const cfg = getBikeConfig(bikeId);
  const rankTier = RANK_TIERS.find((t) => t.rewardBikeId === bikeId);
  const compactCoins =
    cfg.coinPrice >= 1000000
      ? `${(cfg.coinPrice / 1000000).toFixed(cfg.coinPrice % 1000000 === 0 ? 0 : 2).replace(/\.00$/, '')}M`
      : cfg.coinPrice >= 1000
        ? `${Math.round(cfg.coinPrice / 1000)}K`
        : String(cfg.coinPrice);

  if (rankTier) {
    return {
      short: `🏆 ${rankTier.shortName} Rank / 🪙 ${compactCoins}`,
      full: `${cfg.name} is LOCKED — Unlock via ${rankTier.name} (${rankTier.minScore.toLocaleString()} Score) Rank Reward OR ${cfg.coinPrice.toLocaleString()} Coins.`,
    };
  }

  return {
    short: `🪙 ${compactCoins} Coins`,
    full: `${cfg.name} is LOCKED — Unlock in Garage for ${cfg.coinPrice.toLocaleString()} Coins (Level ${cfg.requiredPlayerLevel}).`,
  };
}

const SetupBikeMiniArt: React.FC<{ bikeId: GarageBikeId }> = ({ bikeId }) => {
  const cfg = getBikeConfig(bikeId);
  const isScooty = cfg.bodyStyle === 'scooty';
  const isGold = Boolean(cfg.isGoldKing);

  return (
    <svg viewBox="0 0 110 54" className="w-full h-12 sm:h-14 drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)]">
      <ellipse cx="55" cy="48" rx="40" ry="4" fill="rgba(0,0,0,0.65)" />
      {/* Rear Wheel */}
      <circle cx="25" cy="38" r={isScooty ? 9.5 : 11} fill="#090D16" stroke="#334155" strokeWidth="2.5" />
      <circle cx="25" cy="38" r={isScooty ? 5.5 : 7} fill="#111827" stroke={cfg.wheelAccent} strokeWidth="1.8" />
      <circle cx="25" cy="38" r="2.2" fill="#E2E8F0" />
      {/* Front Wheel */}
      <circle cx="85" cy="38" r={isScooty ? 9.5 : 11} fill="#090D16" stroke="#334155" strokeWidth="2.5" />
      <circle cx="85" cy="38" r={isScooty ? 5.5 : 7} fill="#111827" stroke={cfg.wheelAccent} strokeWidth="1.8" />
      <circle cx="85" cy="38" r="2.2" fill="#E2E8F0" />
      {/* Exhaust */}
      <path
        d={isScooty ? 'M44 38 L17 37' : 'M48 36 L20 27'}
        stroke={isGold ? '#FEF08A' : '#CBD5E1'}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Engine & Swingarm */}
      <line x1="25" y1="38" x2="50" y2="35" stroke="#64748B" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="43" y="27" width="21" height="12" rx="3" fill="#1E293B" stroke="#64748B" strokeWidth="1.2" />
      {/* Front Forks */}
      <line
        x1="85"
        y1="38"
        x2="72"
        y2="14"
        stroke={isGold || cfg.bikeClass === 'S' ? '#FACC15' : '#CBD5E1'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Sculpted Fairing / Body */}
      <path
        d={
          isScooty
            ? 'M18 24 L42 26 L56 26 L68 15 L80 22 L72 37 L44 37 L22 31 Z'
            : 'M17 20 L44 24 L59 14 L85 19 L76 36 L45 36 L26 27 Z'
        }
        fill={cfg.primaryColor}
        stroke={cfg.stripeColor}
        strokeWidth="1.5"
      />
      {/* Secondary Lower Belly / Trim */}
      <path
        d="M44 28 L76 28 L72 36 L45 36 Z"
        fill={cfg.secondaryColor}
        opacity="0.88"
      />
      {/* Seat */}
      <path d="M27 21 L49 24 L45 27 L24 25 Z" fill="#0F172A" />
      {/* Windscreen & Headlight */}
      <path d="M68 14 L78 10 L82 17 Z" fill="#38BDF8" fillOpacity="0.6" />
      <circle cx="85" cy="20" r="2.8" fill="#FEF9C3" />
    </svg>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartDirectGame,
  onStartDirectEndless,
  onPlayLevels,
  onPlayEndless,
  playerLevel,
  highScore,
  bestEndlessDistance,
  totalMissionsCompleted,
  endlessUnlocked,
  rewards,
  missions,
  shop,
  rank,
  conquerorSlots,
  achievements,
  battlePass,
  profile,
  cloudSyncStatus,
  welcomeBanner,
  selectedBike,
  maxCompletedLevel,
  selectedWeather,
  onSelectWeather,
  onSelectBike,
  onMarkShopVisited,
  onBuyShopBike,
  onBuyShopSkin,
  onEquipShopSkin,
  onEquipBpHelmet,
  onBuyCollectionHelmet,
  onEquipBpJacket,
  onBuyCollectionJacket,
  onEquipCharacterSkin,
  onBuyCollectionCharacterSkin,
  onEquipBpTrail,
  onBuyCollectionTrail,
  onEquipProfileFrame,
  onBuyShopPowerUp,
  onBuyStarterPack,
  onBuyLuckyBox,
  onClaimAchievement,
  onApplyTitle,
  bikeCustomState,
  onBuyBikeCustomOption,
  onSaveBikeCustom,
  lastWeekWinnerName,
  tournamentEntries,
  tournamentLoading,
  tournamentError,
  onTournamentWeekChanged,
  onBuyPremiumPass,
  onGooglePlayDiamondsPurchased,
  onGooglePlayRoyalPassPurchased,
  onEarlyUnlockMythicSuit,
  onClaimBpReward,
  onClaimAllBpRewards,
  onClaimRpMission,
  onFirebaseAuthSuccess,
  onContinueAsGuest,
  onUpdateProfile,
  onLogoutFirebase,
  onAdminReset,
  onAdminGift,
  onAdminPaymentApproved,
  shouldAutoShowDaily,
  onDailyAutoShown,
  onClaimDaily,
  onSpinStarted,
  onSpinWon,
  onClaimDailyMission,
  onClaimWeeklyMission,
  onRewardedDiamondAdEarned,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const weatherRef = useRef<WeatherType>(selectedWeather);
  weatherRef.current = selectedWeather;
  const selectedBikeRef = useRef<BikeId>(selectedBike);
  selectedBikeRef.current = selectedBike;
  const equippedSkinRef = useRef(shop.equippedSkin);
  equippedSkinRef.current = shop.equippedSkin;
  const bpCosmeticsRef = useRef(battlePass.cosmetics);
  bpCosmeticsRef.current = battlePass.cosmetics;
  const bikeCustomStateRef = useRef<BikeCustomState>(bikeCustomState);
  bikeCustomStateRef.current = bikeCustomState;

  const [muted, setMuted] = useState<boolean>(sound.muted);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [adminResetStep, setAdminResetStep] = useState<
    'idle' | 'adminPanel' | 'password' | 'confirm' | 'gift' | 'payments'
  >('idle');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminResetError, setAdminResetError] = useState<string | null>(null);
  const [adminResetBusy, setAdminResetBusy] = useState(false);
  const [giftUidInput, setGiftUidInput] = useState('');
  const [giftDiamondInput, setGiftDiamondInput] = useState('');
  const [adminGiftSuccess, setAdminGiftSuccess] = useState<string | null>(null);
  const canShowAdminReset = isDeveloperAdmin(profile.mode, profile.email);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    if (!isDeveloperAdmin(profile.mode, profile.email) || !profile.uid) return false;
    try {
      return sessionStorage.getItem(`kbr_admin_session_${profile.uid}`) === '1';
    } catch {
      return false;
    }
  });
  const isAdminAuthenticated = canShowAdminReset && isAdminLoggedIn;
  const [adminPaymentRequests, setAdminPaymentRequests] = useState<DiamondPaymentRequestRecord[]>(
    []
  );
  const [adminPaymentsLoading, setAdminPaymentsLoading] = useState<boolean>(false);
  const [adminPaymentsError, setAdminPaymentsError] = useState<string | null>(null);
  const [adminLastSeenPaymentMs, setAdminLastSeenPaymentMsState] = useState<number>(() =>
    profile.mode === 'firebase' && profile.uid ? getAdminLastSeenPaymentMs(profile.uid) : 0
  );

  // Sync or clear Admin Login session whenever Firebase account changes or logs out
  useEffect(() => {
    if (!canShowAdminReset || !profile.uid) {
      setIsAdminLoggedIn(false);
      setAdminResetStep('idle');
      return;
    }
    try {
      setIsAdminLoggedIn(sessionStorage.getItem(`kbr_admin_session_${profile.uid}`) === '1');
    } catch {
      setIsAdminLoggedIn(false);
    }
  }, [canShowAdminReset, profile.uid]);
  const [profileInitialTab, setProfileInitialTab] = useState<'profile' | 'achievements' | 'garage'>('profile');
  const [activeModal, setActiveModal] = useState<ActiveModalType>(() =>
    profile.hasChosenAccount ? null : 'login'
  );

  // Keep Login Modal cleanly synced when user logs out or finishes authenticating
  useEffect(() => {
    if (!profile.hasChosenAccount) {
      setActiveModal('login');
    } else {
      setActiveModal((cur) => (cur === 'login' ? null : cur));
    }
  }, [profile.hasChosenAccount]);
  const [bpInitialSeasonTab, setBpInitialSeasonTab] = useState<'s1' | 's2'>('s1');
  const [setupMode, setSetupMode] = useState<'level' | 'endless'>('level');
  const [confettiKey, setConfettiKey] = useState(0);
  const [mails, setMails] = useState<MailItem[]>(INITIAL_MAILS);
  const [diamondToast, setDiamondToast] = useState<string | null>(null);
  const [rewardedAdOpen, setRewardedAdOpen] = useState<boolean>(false);
  const [lockedBikeHint, setLockedBikeHint] = useState<string | null>(null);
  const [myInviteCode, setMyInviteCode] = useState<string>(() =>
    profile.mode === 'firebase' && profile.uid
      ? generateCandidateInviteCode(profile.name, profile.uid, 0)
      : ''
  );
  const [friends, setFriends] = useState<FriendListItem[]>([]);
  const [friendsLoading, setFriendsLoading] = useState<boolean>(false);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [incomingRaceInvites, setIncomingRaceInvites] = useState<IncomingRaceInvite[]>([]);

  const ownedBikeSet = new Set<GarageBikeId>(['fzn-turbo']);
  rewards.ownedBikes.forEach((id) => ownedBikeSet.add(normalizeBikeId(id)));
  const setupBikeIds: GarageBikeId[] = Array.from(
    new Set<GarageBikeId>([
      ...RACE_SETUP_BIKE_IDS,
      ...Array.from(ownedBikeSet),
    ])
  );

  const selectedBikeCfg = getBikeConfig(selectedBike);
  const dailyStatus = getDailyRewardStatus(rewards);
  const { isFreeReady } = getFreeSpinStatus(rewards);
  const claimableMissionsCount = countClaimableMissions(missions);
  const unclaimedAchievementsCount = countUnclaimedAchievements(achievements);
  const bpInfo = getBpLevelInfo(battlePass.xp);
  const daysRemaining = getSeasonDaysRemaining(battlePass.seasonStartedAt);
  const rpMissionStats = {
    dailyMeters: Math.max(
      missions.dailyProgress.no_crash_meters,
      achievements.stats.totalMeters > 0 ? Math.min(500, achievements.stats.totalMeters) : 0
    ),
    dailyCoins: missions.dailyProgress.coins,
    weeklyGames: Math.max(profile.totalGames, achievements.stats.gamesPlayed ?? 0),
    weeklyNearMiss: Math.max(missions.dailyProgress.near_miss, achievements.stats.totalNearMiss),
    rpLevel: bpInfo.level,
    totalMeters: Math.max(profile.totalDistance, achievements.stats.totalMeters),
    totalScore: rank.totalScore,
  };
  const rpMissionsList = evaluateRpMissions(battlePass, rpMissionStats);
  const claimableRpMissionsCount = rpMissionsList.filter((m) => m.canClaim).length;
  const claimableBpCount = countClaimableBpRewards(battlePass) + claimableRpMissionsCount;
  const hasShopNewBadge = !shop.hasVisitedShop || !shop.starterPackClaimed;

  const unreadMailCount = mails.filter((m) => m.unread).length;
  const newPaymentRequestsCount = isAdminAuthenticated
    ? adminPaymentRequests.filter(
        (r) => r.status === 'pending' && r.createdAtMs > adminLastSeenPaymentMs
      ).length
    : 0;
  const pendingPaymentRequestsCount = isAdminAuthenticated
    ? adminPaymentRequests.filter((r) => r.status === 'pending').length
    : 0;

  const markAdminPaymentRequestsSeen = () => {
    if (!isAdminAuthenticated || !profile.uid) return;
    const latestMs = adminPaymentRequests.reduce(
      (max, item) => (item.createdAtMs > max ? item.createdAtMs : max),
      0
    );
    const seenAt = Math.max(Date.now(), latestMs);
    setAdminLastSeenPaymentMsState(seenAt);
    setAdminLastSeenPaymentMs(profile.uid, seenAt);
  };

  // Real-time listener for Diamond Shop Payment Requests (ONLY AFTER Admin Login!)
  useEffect(() => {
    if (!isAdminAuthenticated || profile.mode !== 'firebase' || !profile.uid) {
      setAdminPaymentRequests([]);
      setAdminPaymentsLoading(false);
      setAdminPaymentsError(null);
      return;
    }

    setAdminLastSeenPaymentMsState(getAdminLastSeenPaymentMs(profile.uid));
    setAdminPaymentsLoading(true);
    setAdminPaymentsError(null);

    const unsubscribe = subscribeAdminPaymentRequests(
      (items) => {
        setAdminPaymentRequests(items);
        setAdminPaymentsLoading(false);
        setAdminPaymentsError(null);
      },
      (err) => {
        setAdminPaymentsLoading(false);
        setAdminPaymentsError(err.message);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [isAdminAuthenticated, profile.mode, profile.uid]);

  // Clear red notification badge immediately when Admin opens Payment Requests
  useEffect(() => {
    if (
      isAdminAuthenticated &&
      activeModal === 'settings' &&
      adminResetStep === 'payments' &&
      newPaymentRequestsCount > 0
    ) {
      markAdminPaymentRequestsSeen();
    }
  }, [isAdminAuthenticated, activeModal, adminResetStep, newPaymentRequestsCount]);
  const hasUnlimitedPetrol =
    typeof battlePass.unlimitedPetrolUntil === 'number' &&
    battlePass.unlimitedPetrolUntil > Date.now();
  const rareDiamonds = rewards.diamonds ?? 0;
  const rpOverallPct = Math.min(100, Math.max(1, Math.round((bpInfo.level / 100) * 100)));
  const bellAlertCount =
    (isFreeReady ? 1 : 0) + (unclaimedAchievementsCount > 0 ? 1 : 0);

  const profileInitial = (profile.name || 'H').trim().slice(0, 1).toUpperCase() || 'H';

  // Auto-open Daily Reward popup once when player opens the game on a new day (only after login choice)
  useEffect(() => {
    if (
      shouldAutoShowDaily &&
      dailyStatus.canClaimToday &&
      profile.hasChosenAccount &&
      activeModal === null
    ) {
      onDailyAutoShown();
      const t = window.setTimeout(() => {
        setActiveModal('daily');
      }, 320);
      return () => window.clearTimeout(t);
    }
  }, [
    shouldAutoShowDaily,
    dailyStatus.canClaimToday,
    profile.hasChosenAccount,
    activeModal,
    onDailyAutoShown,
  ]);

  // Live 60FPS Saddar Karachi + Large Hero Bike Character framed inside open center stageRef
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Bike + Rider ALWAYS 100% DEAD-CENTER horizontally on the Karachi Road, 10% smaller & upright
      const bikeCenterX = w * 0.5;
      let bikeGroundY = h * 0.70;
      let bikeScale = Math.min(w / 225, h / 460) * 1.15 * 0.9;

      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        if (rect.height > 40 && rect.width > 60) {
          bikeGroundY = rect.bottom - Math.min(24, rect.height * 0.1);
          // 10% smaller than previous scale so full bike sits cleanly centered in the road with ample breathing room
          bikeScale = Math.min(rect.height / 126, w / 225, 2.0) * 0.9;
          bikeScale = Math.max(0.76, bikeScale);
        }
      }

      const elapsed = (now - startTime) / 1000;
      drawHomeScene(ctx, w, h, elapsed, bikeGroundY, bikeScale, weatherRef.current, {
        riderName: 'KARACHI', // Keep player name hidden from Main Menu canvas unless custom jacket name is set
        bikeId: selectedBikeRef.current,
        skinId: equippedSkinRef.current,
        bpCosmetics: bpCosmeticsRef.current,
        bikeCenterX,
        bikeCustom: getBikeCustomForBike(bikeCustomStateRef.current, selectedBikeRef.current),
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggleSound = () => {
    const nextMuted = !muted;
    sound.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) {
      sound.playTap();
    }
  };

  const handleOpenGarage = () => {
    sound.playTap();
    onPlayLevels();
  };

  const handleOpenGameSetup = () => {
    sound.playTap();
    setSetupMode('level');
    setActiveModal('game-setup');
  };

  const handleOpenEndlessSetup = () => {
    sound.playTap();
    setSetupMode('endless');
    setActiveModal('game-setup');
  };

  const handleDirectStart = () => {
    sound.playTap();
    setActiveModal(null);
    if (setupMode === 'endless') {
      onStartDirectEndless();
    } else {
      onStartDirectGame();
    }
  };

  const handleEndlessMode = () => {
    sound.playTap();
    if (!endlessUnlocked) {
      setActiveModal('endless-locked');
      return;
    }
    onPlayEndless();
  };

  const openModal = (type: Exclude<ActiveModalType, null>) => {
    sound.playTap();
    if (type === 'shop') {
      onMarkShopVisited();
    }
    if (type === 'diamonds') {
      setDiamondToast(null);
    }
    if (type === 'season2') {
      setBpInitialSeasonTab('s2');
      setActiveModal('battlepass');
      return;
    }
    if (type === 'battlepass') {
      setBpInitialSeasonTab('s1');
    }
    setActiveModal(type);
  };

  const closeModal = () => {
    sound.playTap();
    setActiveModal(null);
  };

  const triggerConfetti = () => setConfettiKey((k) => k + 1);

  const handleMarkMailRead = (mailId: string) => {
    sound.playTap();
    setMails((prev) => prev.map((m) => (m.id === mailId ? { ...m, unread: false } : m)));
  };

  const handleMarkAllMailsRead = () => {
    sound.playTap();
    setMails((prev) => prev.map((m) => ({ ...m, unread: false })));
  };

  const isFirebaseUser = profile.mode === 'firebase' && Boolean(profile.uid);
  const myRankName = getRankProgress(rank.totalScore).displayName;
  const myRiderProfile: SyncRiderProfileInput | null =
    isFirebaseUser && profile.uid
      ? {
          uid: profile.uid,
          name: profile.name,
          flag: profile.flag || '🇵🇰',
          photoUrl: profile.photoUrl || '',
          level: playerLevel,
          rankName: myRankName,
          equippedFrame: rank.equippedFrame,
          bikeName: selectedBikeCfg.name,
        }
      : null;

  // Register permanent unique invite code & sync live rider card in Firestore (/riderProfiles + /inviteCodes)
  useEffect(() => {
    if (!isFirebaseUser || !profile.uid) {
      setMyInviteCode('');
      return;
    }
    let cancelled = false;
    const fallbackCode = generateCandidateInviteCode(profile.name, profile.uid, 0);
    setMyInviteCode((prev) => prev || fallbackCode);

    void ensureAndSyncRiderProfile({
      uid: profile.uid,
      name: profile.name,
      flag: profile.flag || '🇵🇰',
      photoUrl: profile.photoUrl || '',
      level: playerLevel,
      rankName: myRankName,
      equippedFrame: rank.equippedFrame,
      bikeName: selectedBikeCfg.name,
    }).then((code) => {
      if (!cancelled && code) {
        setMyInviteCode(code);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    isFirebaseUser,
    profile.uid,
    profile.name,
    profile.flag,
    profile.photoUrl,
    playerLevel,
    myRankName,
    rank.equippedFrame,
    selectedBikeCfg.name,
  ]);

  // Live Online/Offline presence heartbeat + Firebase mutual Friends & Race Invites subscriptions
  useEffect(() => {
    if (!isFirebaseUser || !profile.uid) {
      setFriends([]);
      setFriendsLoading(false);
      setFriendsError(null);
      setIncomingRaceInvites([]);
      return;
    }
    const uid = profile.uid;
    setFriendsLoading(true);
    setFriendsError(null);

    const unsubFriends = subscribeMyFriends(
      uid,
      (list) => {
        setFriends(list);
        setFriendsLoading(false);
        setFriendsError(null);
      },
      (errMsg) => {
        setFriendsLoading(false);
        setFriendsError(errMsg);
      }
    );

    const unsubInvites = subscribeIncomingRaceInvites(uid, (invites) => {
      setIncomingRaceInvites(invites);
    });

    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void setRiderPresence(uid, true);
      }
    }, 60000);

    const handleVisibility = () => {
      void setRiderPresence(uid, document.visibilityState === 'visible');
    };
    const handleUnload = () => {
      void setRiderPresence(uid, false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      unsubFriends();
      unsubInvites();
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [isFirebaseUser, profile.uid]);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#070B14] text-white">
      {/* Live animated 60FPS Karachi Skyline + Selected Hero Bike & Rider */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        aria-label="Karachi Bike Runner Main Menu featuring your selected bike and rider"
      />

      {/* Subtle dark top/bottom studio atmospheric gradients */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/88 via-slate-950/50 to-transparent z-[1]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/88 via-slate-950/40 to-transparent z-[1]" />

      {/* REAL LOGIN WELCOME TOAST BANNER */}
      {welcomeBanner && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-40">
          <div className="px-4 py-1.5 rounded-full bg-emerald-600/95 text-white font-black text-xs sm:text-sm shadow-xl border border-emerald-300/60 backdrop-blur-md whitespace-nowrap">
            {welcomeBanner}
          </div>
        </div>
      )}

      {/* CLEAN ZERO-OVERLAP FLEX SHELL */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between">
        {/* ==================== 1. TOP BAR (PROFILE CIRCLE + CURRENCIES + RIGHT ICONS) ==================== */}
        <header className="shrink-0 z-30 w-full px-2 sm:px-4 pt-1.5 pb-1.5 bg-slate-950/78 backdrop-blur-md border-b border-amber-400/20 shadow-[0_6px_22px_rgba(0,0,0,0.55)]">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-1.5 sm:gap-3">
            {/* FIX 1: TOP LEFT — ONLY Level Above + Circular GREEN Profile Pic ("H"/Photo) + Pakistan Flag Below (NO NAME!) */}
            <button
              type="button"
              onClick={() => {
                setProfileInitialTab('profile');
                openModal('profile');
              }}
              aria-label="Open Full Player Profile"
              className="flex flex-col items-center justify-center shrink-0 px-1 py-0.5 rounded-xl hover:bg-white/5 cursor-pointer transition-all active:scale-95"
            >
              <span className="text-[9px] sm:text-[10px] font-black text-amber-300 leading-none mb-0.5 tracking-wide drop-shadow">
                Level {playerLevel}
              </span>
              <ProfileFrameAvatar
                photoUrl={profile.photoUrl}
                name={profile.name || profileInitial}
                frameId={rank.equippedFrame}
                conquerorSeasonLabel={
                  rank.equippedConquerorSeasonLabel ||
                  rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
                  undefined
                }
                size="sm"
              />
              <span className="text-[11px] sm:text-xs leading-none -mt-1.5 drop-shadow relative z-30">
                {profile.flag || '🇵🇰'}
              </span>
            </button>

            {/* TOP CENTER: Coins + Petrol 100/100 + RARE Diamonds */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Coins Pill */}
              <button
                type="button"
                onClick={() => openModal('shop')}
                title="Coins — Open Shop"
                className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg bg-gradient-to-b from-slate-800/95 to-slate-900/95 hover:brightness-110 border border-amber-400/50 shadow-inner cursor-pointer transition-all"
              >
                <SpinningCoin3D size="sm" />
                <span className="font-black text-[10.5px] sm:text-xs text-amber-300 tabular-nums">
                  <AnimatedCoinsValue value={rewards.walletCoins} />
                </span>
              </button>

              {/* Petrol 100/100 Pill */}
              <div
                title={hasUnlimitedPetrol ? 'Unlimited Petrol Active' : 'Full Tank Petrol Ready'}
                className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg bg-gradient-to-b from-slate-800/95 to-slate-900/95 border border-emerald-400/40 shadow-inner"
              >
                <Fuel className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
                <span className="font-extrabold text-[10px] sm:text-xs text-emerald-300 tabular-nums whitespace-nowrap">
                  {hasUnlimitedPetrol ? '∞/100' : '100/100'}
                </span>
              </div>

              {/* FIX 2: RARE DIAMONDS PILL ("RARE" tag above + Click opens "Diamond se Premium Royal Pass lo!") */}
              <button
                type="button"
                onClick={() => openModal('diamonds')}
                title="Diamond Shop"
                className="relative flex flex-col items-center px-2 sm:px-2.5 pt-0.5 pb-1 rounded-lg bg-gradient-to-b from-sky-900/95 via-indigo-950/95 to-slate-950/95 hover:brightness-115 border border-cyan-300/70 shadow-[0_0_12px_rgba(56,189,248,0.35)] cursor-pointer transition-all active:scale-95"
              >
                <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-widest text-cyan-300 leading-none mb-0.5">
                  RARE
                </span>
                <div className="flex items-center gap-1 leading-none">
                  <Gem className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-300 shrink-0" />
                  <span className="font-black text-[10.5px] sm:text-xs text-white tabular-nums">
                    {rareDiamonds}
                  </span>
                </div>
              </button>
            </div>

            {/* TOP RIGHT: Settings + Bell + Mail */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openModal('settings')}
                aria-label="Settings"
                title="Settings"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 hover:border-amber-400/50 flex items-center justify-center text-slate-200 hover:text-amber-300 cursor-pointer transition-all"
              >
                <Settings className="w-4 h-4" />
                {isAdminAuthenticated && newPaymentRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center border border-slate-950 shadow-sm">
                    {newPaymentRequestsCount > 99 ? '99+' : newPaymentRequestsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openModal('notifications')}
                aria-label="Notifications and Events"
                title="Notifications & Weather"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 hover:border-amber-400/50 flex items-center justify-center text-slate-200 hover:text-amber-300 cursor-pointer transition-all"
              >
                <Bell className="w-4 h-4" />
                {bellAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border border-slate-950">
                    {bellAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openModal('mail')}
                aria-label="Mail Inbox"
                title="Mail Inbox"
                className="relative h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 hover:border-amber-400/50 flex items-center gap-1 text-slate-200 hover:text-amber-300 cursor-pointer transition-all"
              >
                <Mail className="w-4 h-4 shrink-0" />
                {unreadMailCount > 0 && (
                  <span className="hidden md:inline text-[10px] font-black text-amber-300 whitespace-nowrap">
                    {unreadMailCount} New
                  </span>
                )}
                {unreadMailCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border border-slate-950">
                    {unreadMailCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* LIVE WELCOME & SAVE STATUS BAR (GOOGLE CLOUD SAVE / GUEST MOBILE STORAGE) */}
          <div className="max-w-6xl mx-auto mt-1 pt-1 border-t border-white/10 flex items-center justify-center">
            {profile.mode === 'firebase' ? (
              cloudSyncStatus === 'offline' ? (
                <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold text-rose-300 tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.95)] shrink-0" />
                  <span>Welcome, {profile.name} · Offline - Check Your Internet</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold text-emerald-300 tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)] animate-pulse shrink-0" />
                  <span>Welcome, {profile.name} · Cloud Save ON</span>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={() => openModal('login')}
                className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold text-sky-300 hover:text-amber-300 tracking-wide cursor-pointer transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)] shrink-0" />
                <span>Welcome, {profile.name}</span>
                <span className="px-1.5 py-0.2 rounded bg-sky-500/25 border border-sky-400/50 text-[9px] font-black uppercase text-sky-200">
                  Guest
                </span>
                <span className="text-slate-300">· Saved on Device</span>
              </button>
            )}
          </div>
        </header>

        {/* ==================== 5-BUTTON HORIZONTAL ROW AT TOP (TITLE REMOVED) ==================== */}
        <div className="shrink-0 z-20 w-full max-w-6xl mx-auto px-2 sm:px-4 pt-1 pb-1 flex flex-col items-center gap-1.5">
          {/* 5 EQUAL BUTTONS IN ONE STRAIGHT HORIZONTAL LINE AT THE TOP (INCLUDES SPIN WHEEL!) */}
          <div className="w-full max-w-xl grid grid-cols-5 gap-1 sm:gap-2">
            {/* 1. DAILY */}
            <button
              type="button"
              onClick={() => openModal('daily')}
              className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 px-1 rounded-xl bg-slate-900/85 hover:bg-slate-800/95 border border-amber-400/40 hover:border-amber-300 backdrop-blur-md shadow cursor-pointer transition-all active:scale-95"
            >
              {dailyStatus.canClaimToday && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 border border-slate-950 animate-pulse" />
              )}
              <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span className="text-[8.5px] sm:text-[10.5px] font-black uppercase tracking-tight text-amber-100 leading-none truncate">
                DAILY
              </span>
            </button>

            {/* 2. FRIENDS */}
            <button
              type="button"
              onClick={() => openModal('friends')}
              className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 px-1 rounded-xl bg-slate-900/85 hover:bg-slate-800/95 border border-sky-400/35 hover:border-sky-300 backdrop-blur-md shadow cursor-pointer transition-all active:scale-95"
            >
              {incomingRaceInvites.length > 0 ? (
                <span className="absolute -top-1.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[8.5px] font-black flex items-center justify-center border border-slate-950 animate-pulse shadow">
                  {incomingRaceInvites.length}
                </span>
              ) : friends.some((f) => f.isOnlineNow) ? (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
              ) : null}
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400 shrink-0" />
              <span className="text-[8.5px] sm:text-[10.5px] font-black uppercase tracking-tight text-slate-100 leading-none truncate">
                FRIENDS
              </span>
            </button>

            {/* 3. SHOP */}
            <button
              type="button"
              onClick={() => openModal('shop')}
              className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 px-1 rounded-xl bg-slate-900/85 hover:bg-slate-800/95 border border-emerald-400/40 hover:border-emerald-300 backdrop-blur-md shadow cursor-pointer transition-all active:scale-95"
            >
              {hasShopNewBadge && (
                <span className="absolute -top-1.5 -right-0.5 px-1 py-0.5 rounded bg-rose-500 text-white text-[7px] font-black leading-none shadow">
                  NEW
                </span>
              )}
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
              <span className="text-[8.5px] sm:text-[10.5px] font-black uppercase tracking-tight text-slate-100 leading-none truncate">
                SHOP
              </span>
            </button>

            {/* 4. LEADERS */}
            <button
              type="button"
              onClick={() => openModal('leaderboard')}
              className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 px-1 rounded-xl bg-slate-900/85 hover:bg-slate-800/95 border border-yellow-400/40 hover:border-yellow-300 backdrop-blur-md shadow cursor-pointer transition-all active:scale-95"
            >
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400 shrink-0" />
              <span className="text-[8.5px] sm:text-[10.5px] font-black uppercase tracking-tight text-slate-100 leading-none truncate">
                LEADERS
              </span>
            </button>

            {/* 5. SPIN WHEEL (RESTORED & NEVER DELETED!) */}
            <button
              type="button"
              onClick={() => openModal('spin')}
              className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 px-1 rounded-xl bg-gradient-to-b from-fuchsia-950/90 to-slate-900/90 hover:brightness-115 border border-fuchsia-400/55 hover:border-yellow-300 backdrop-blur-md shadow cursor-pointer transition-all active:scale-95"
            >
              {isFreeReady && (
                <span className="absolute -top-1.5 -right-0.5 px-1 py-0.5 rounded bg-emerald-500 text-slate-950 text-[7px] font-black leading-none shadow animate-pulse">
                  FREE
                </span>
              )}
              <Disc className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-fuchsia-300 shrink-0" />
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-tight text-fuchsia-100 leading-none truncate">
                SPIN WHEEL
              </span>
            </button>
          </div>

          {/* WEEKLY TOURNAMENT SUB-ROW: Last Week Winner (Left) + WEEKLY TOURNAMENT directly below SPIN WHEEL (Right) */}
          <div className="w-full max-w-xl flex items-center justify-between gap-2 pt-0.5">
            {/* Left: Last Week Winner Banner */}
            <div className="min-w-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/78 border border-amber-400/35 backdrop-blur-md shadow">
              <Crown className="w-3.5 h-3.5 text-yellow-300 fill-amber-400/50 shrink-0" />
              <span className="text-[9.5px] sm:text-[11px] font-bold text-slate-200 truncate">
                Last Week Winner:{' '}
                <strong className="text-yellow-300 font-black">
                  {lastWeekWinnerName || 'No Winner Yet'}
                </strong>
              </span>
            </div>

            {/* Right (Directly Below SPIN WHEEL): WEEKLY TOURNAMENT Premium Golden Button */}
            <button
              type="button"
              onClick={() => openModal('tournament')}
              className="relative shrink-0 flex items-center justify-center gap-1.5 py-1.5 px-2.5 sm:px-3 rounded-xl bg-gradient-to-b from-amber-900/90 via-yellow-950/90 to-slate-950/95 hover:brightness-115 border border-yellow-400/80 hover:border-yellow-200 backdrop-blur-md shadow-[0_0_16px_rgba(250,204,21,0.38)] cursor-pointer transition-all active:scale-95"
            >
              <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[7px] font-black uppercase leading-none shadow animate-pulse">
                LIVE
              </span>
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-300 shrink-0 drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]" />
              <span className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-tight text-yellow-200 leading-none whitespace-nowrap">
                WEEKLY TOURNAMENT
              </span>
            </button>
          </div>
        </div>

        {/* ==================== 2. CLEAN CENTER HERO STAGE (BIKE DEAD-CENTER ON ROAD) ==================== */}
        <section className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-end px-2 sm:px-4">
          {/* Open Full-Width Viewport Box — Bike & Rider stand dead-center, straight on the Karachi Road */}
          <div
            ref={stageRef}
            className="flex-1 w-full min-h-[160px] cursor-pointer"
            onClick={handleOpenGarage}
            title="Tap bike to open Garage"
          />

          {/* Applied Achievement Title displayed cleanly & prominently below the Bike */}
          {achievements.equippedTitleId && (
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setProfileInitialTab('achievements');
                openModal('profile');
              }}
              aria-label="Active Rider Title — Open Achievements"
              className="mb-2 z-20 cursor-pointer transition-transform hover:scale-105 active:scale-95"
            >
              <TitleBadge titleId={achievements.equippedTitleId} variant="menu" />
            </button>
          )}
        </section>

        {/* ==================== 4. CLEAN BOTTOM DOCK: START GAME + ENDLESS MODE + NAV TABS ==================== */}
        <nav
          aria-label="Main Menu Navigation"
          className="shrink-0 z-30 w-full px-2.5 sm:px-4 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 bg-slate-950/88 backdrop-blur-md border-t border-amber-400/25 shadow-[0_-8px_26px_rgba(0,0,0,0.68)]"
        >
          <div className="max-w-3xl mx-auto flex flex-col gap-2">
            {/* PRIMARY ACTION ROW: [ ▶️ START GAME ] + [ ♾️ ENDLESS MODE ] SIDE-BY-SIDE */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {/* START GAME — NORMAL RACE SETUP */}
              <button
                type="button"
                onClick={handleOpenGameSetup}
                className="h-[50px] sm:h-[58px] px-2.5 sm:px-4 rounded-2xl bg-gradient-to-b from-[#22C55E] via-[#16A34A] to-[#15803D] hover:brightness-110 border-2 border-[#86EFAC] shadow-[0_4px_0_#14532D,0_0_22px_rgba(34,197,94,0.48)] active:translate-y-[2px] flex items-center justify-center gap-1.5 sm:gap-2.5 text-white cursor-pointer transition-all"
              >
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white stroke-white shrink-0" />
                <div className="text-left leading-none min-w-0">
                  <div className="font-display font-black text-base sm:text-2xl uppercase tracking-wider drop-shadow-sm whitespace-nowrap">
                    START GAME
                  </div>
                  <div className="text-[8.5px] sm:text-[10px] font-extrabold text-emerald-100 uppercase tracking-wider mt-0.5 truncate">
                    NORMAL RACE
                  </div>
                </div>
              </button>

              {/* ENDLESS MODE — OPENS BIKE + WEATHER SETUP THEN ENDLESS RACE */}
              <button
                type="button"
                onClick={handleOpenEndlessSetup}
                className="h-[50px] sm:h-[58px] px-2.5 sm:px-4 rounded-2xl bg-gradient-to-b from-[#38BDF8] via-[#0284C7] to-[#1D4ED8] hover:brightness-110 border-2 border-[#7DD3FC] shadow-[0_4px_0_#1E3A8A,0_0_22px_rgba(56,189,248,0.5)] active:translate-y-[2px] flex items-center justify-center gap-1.5 sm:gap-2.5 text-white cursor-pointer transition-all"
              >
                <InfinityIcon className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.8] text-amber-200 shrink-0" />
                <div className="text-left leading-none min-w-0">
                  <div className="font-display font-black text-base sm:text-2xl uppercase tracking-wider drop-shadow-sm whitespace-nowrap">
                    ENDLESS MODE
                  </div>
                  <div className="text-[8.5px] sm:text-[10px] font-extrabold text-cyan-100 uppercase tracking-wider mt-0.5 truncate">
                    {bestEndlessDistance > 0
                      ? `BEST: ${bestEndlessDistance.toLocaleString()}m · +1 💎/1KM`
                      : 'NO LIMIT · +1 💎/1KM'}
                  </div>
                </div>
              </button>
            </div>

            {/* SECONDARY NAV ROW: GARAGE | ROYAL PASS | MISSIONS | RANK */}
            <div className="grid grid-cols-4 items-center gap-1.5 sm:gap-2.5">
              {/* 1. GARAGE */}
              <button
                type="button"
                onClick={handleOpenGarage}
                className="h-[42px] sm:h-[48px] rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/60 flex items-center justify-center gap-1.5 text-slate-100 hover:text-amber-300 cursor-pointer transition-all active:scale-95 px-1.5"
              >
                <Bike className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 shrink-0" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide leading-none truncate">
                  GARAGE
                </span>
              </button>

              {/* 2. ROYAL PASS */}
              <button
                type="button"
                onClick={() => openModal('battlepass')}
                className="relative h-[42px] sm:h-[48px] rounded-xl bg-gradient-to-b from-amber-950/90 to-slate-900/95 hover:brightness-115 border border-amber-400/60 flex items-center justify-center gap-1.5 text-amber-200 cursor-pointer transition-all active:scale-95 px-1.5"
              >
                {claimableBpCount > 0 && (
                  <span className="absolute -top-1.5 right-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black leading-none border border-slate-950">
                    {claimableBpCount}
                  </span>
                )}
                <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 fill-yellow-400/30 shrink-0" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide leading-none whitespace-nowrap">
                  ROYAL PASS
                </span>
              </button>

              {/* 3. MISSIONS */}
              <button
                type="button"
                onClick={() => openModal('missions')}
                className="relative h-[42px] sm:h-[48px] rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400/60 flex items-center justify-center gap-1.5 text-slate-100 hover:text-emerald-300 cursor-pointer transition-all active:scale-95 px-1.5"
              >
                {claimableMissionsCount > 0 && (
                  <span className="absolute -top-1.5 right-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black leading-none border border-slate-950">
                    {claimableMissionsCount}
                  </span>
                )}
                <Target className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide leading-none truncate">
                  MISSIONS
                </span>
              </button>

              {/* 4. RANK */}
              <button
                type="button"
                onClick={() => openModal('rank')}
                className="h-[42px] sm:h-[48px] rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700 hover:border-yellow-400/60 flex items-center justify-center gap-1.5 text-slate-100 hover:text-yellow-300 cursor-pointer transition-all active:scale-95 px-1.5"
              >
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide leading-none truncate">
                  RANK
                </span>
              </button>
            </div>
          </div>
        </nav>

        {/* AD #1: FIXED BOTTOM BANNER AD — MAIN SCREEN ONLY */}
        <AdBanner />
      </div>

      {/* ==================== CORE GAME MODALS (ALL PRESERVED INTACT) ==================== */}

      {/* GAME SETUP MODAL ("RACE TAYAR KARO" — BIKE CHUNO + WEATHER CHUNO + BACK / START RACE) */}
      {activeModal === 'game-setup' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/86 backdrop-blur-md"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-setup-title"
        >
          <div
            className="w-full max-w-2xl max-h-[94dvh] rounded-3xl bg-gradient-to-b from-[#0E172A] via-[#0A1020] to-[#060912] border-2 border-amber-400/70 shadow-[0_0_50px_rgba(250,204,21,0.28)] overflow-hidden text-white flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: RACE TAYAR KARO (Normal Race OR Endless Mode) */}
            <div
              className={`shrink-0 px-4 sm:px-6 py-3.5 border-b flex items-center justify-between gap-2 ${
                setupMode === 'endless'
                  ? 'bg-gradient-to-r from-cyan-500/25 via-slate-900/90 to-blue-600/20 border-cyan-400/45'
                  : 'bg-gradient-to-r from-amber-500/20 via-slate-900/90 to-emerald-500/15 border-amber-400/35'
              }`}
            >
              <div>
                <div
                  className={`text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] flex items-center gap-1.5 ${
                    setupMode === 'endless' ? 'text-cyan-300' : 'text-amber-300'
                  }`}
                >
                  {setupMode === 'endless' ? (
                    <>
                      <InfinityIcon className="w-3.5 h-3.5" />
                      <span>ENDLESS MODE SETUP</span>
                    </>
                  ) : (
                    <span>GAME SETUP</span>
                  )}
                </div>
                <h2
                  id="game-setup-title"
                  className={`font-display font-black text-2xl sm:text-3xl uppercase tracking-wide bg-clip-text text-transparent leading-tight ${
                    setupMode === 'endless'
                      ? 'bg-gradient-to-r from-[#E0F2FE] via-[#38BDF8] to-[#FACC15]'
                      : 'bg-gradient-to-r from-[#FEF9C3] via-[#FACC15] to-[#F59E0B]'
                  }`}
                >
                  {setupMode === 'endless' ? 'ENDLESS RACE SETUP' : 'RACE SETUP'}
                </h2>
                {setupMode === 'endless' && (
                  <p className="text-[10.5px] sm:text-xs font-bold text-cyan-100/90 mt-0.5">
                    No Finish Line • Every 1000m = +1 💎 Diamond • Near Miss +50
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close Game Setup"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer active:scale-90 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body: SECTION 1 (CHOOSE BIKE) + SECTION 2 (CHOOSE WEATHER) */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
              {/* SECTION 1: CHOOSE BIKE */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Bike className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                    <h3 className="font-display font-black text-base sm:text-lg uppercase tracking-wider text-amber-200">
                      CHOOSE BIKE
                    </h3>
                  </div>
                  <span className="text-[11px] font-black text-emerald-300 uppercase tracking-wide">
                    Selected: {selectedBikeCfg.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                  {setupBikeIds.map((bId) => {
                    const cfg = getBikeConfig(bId);
                    const isUnlocked = ownedBikeSet.has(bId);
                    const isSelected = isUnlocked && selectedBikeCfg.id === bId;
                    const isGolden = bId === 'valkyrie' || bId === 'golden-aura';
                    const unlockGuide = !isUnlocked ? getBikeUnlockGuide(bId) : null;

                    return (
                      <button
                        key={bId}
                        type="button"
                        aria-disabled={!isUnlocked}
                        onClick={() => {
                          if (!isUnlocked) {
                            sound.playDuck();
                            setLockedBikeHint(unlockGuide?.full ?? `${cfg.name} is LOCKED!`);
                            return;
                          }
                          sound.playTap();
                          setLockedBikeHint(null);
                          onSelectBike(bId);
                        }}
                        className={`relative p-2.5 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-between gap-1.5 ${
                          !isUnlocked
                            ? 'bg-slate-950/95 border-slate-700/75 opacity-80 cursor-not-allowed'
                            : isSelected
                              ? 'cursor-pointer active:scale-[0.97] bg-gradient-to-b from-amber-500/25 via-amber-900/35 to-slate-950 border-yellow-300 shadow-[0_0_20px_rgba(250,204,21,0.45)]'
                              : isGolden
                                ? 'cursor-pointer active:scale-[0.97] bg-gradient-to-b from-amber-950/45 to-slate-950/90 border-amber-500/40 hover:border-amber-300'
                                : 'cursor-pointer active:scale-[0.97] bg-slate-900/90 border-slate-700/80 hover:border-slate-400'
                        }`}
                      >
                        {isSelected ? (
                          <span className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow border-2 border-slate-950 z-10">
                            <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                          </span>
                        ) : !isUnlocked ? (
                          <span className="absolute -top-2 -right-1.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[8.5px] font-black uppercase tracking-wider flex items-center gap-0.5 shadow border border-rose-300/70 z-10">
                            <Lock className="w-2.5 h-2.5 stroke-[2.8]" />
                            LOCKED
                          </span>
                        ) : null}

                        <span
                          className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                            !isUnlocked
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : cfg.bikeClass === 'S'
                                ? 'bg-yellow-400 text-slate-950'
                                : 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                          }`}
                        >
                          CLASS {cfg.bikeClass}
                        </span>

                        <div className="relative w-full flex items-center justify-center">
                          <div className={!isUnlocked ? 'opacity-45 grayscale-[35%] w-full' : 'w-full'}>
                            <SetupBikeMiniArt bikeId={bId} />
                          </div>
                          {!isUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-8 h-8 rounded-full bg-slate-950/90 border border-amber-400/75 flex items-center justify-center shadow-lg">
                                <Lock className="w-4 h-4 text-amber-400 stroke-[2.6]" />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="w-full">
                          <div
                            className={`font-display font-black text-xs sm:text-sm uppercase tracking-wide leading-tight ${
                              !isUnlocked
                                ? 'text-slate-300'
                                : isSelected || isGolden
                                  ? 'text-yellow-200'
                                  : 'text-white'
                            }`}
                          >
                            {cfg.name}
                          </div>
                          <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                            {cfg.maxKmh} KM/H
                          </div>
                          {!isUnlocked && unlockGuide && (
                            <div className="mt-1 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[8.5px] font-extrabold text-amber-200 leading-tight">
                              {unlockGuide.short}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {lockedBikeHint && (
                  <div className="mt-2.5 px-3 py-2 rounded-xl bg-rose-950/75 border border-rose-500/50 text-rose-100 text-[11px] font-bold flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>{lockedBikeHint}</span>
                  </div>
                )}
              </div>

              {/* SECTION 2: WEATHER CHUNO */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                  <h3 className="font-display font-black text-base sm:text-lg uppercase tracking-wider text-amber-200">
                    CHOOSE WEATHER
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {/* 1. DAY (SUNNY) */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSelectWeather('sunny');
                    }}
                    className={`relative p-3 sm:p-4 rounded-2xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] ${
                      selectedWeather === 'sunny'
                        ? 'bg-gradient-to-b from-amber-400/30 via-orange-500/20 to-slate-950 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                        : 'bg-slate-900/90 border-slate-700/80 hover:border-amber-400/60'
                    }`}
                  >
                    {selectedWeather === 'sunny' && (
                      <span className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow border-2 border-slate-950">
                        <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                      </span>
                    )}
                    <span className="text-2xl sm:text-3xl leading-none">☀️</span>
                    <div className="font-display font-black text-sm sm:text-lg uppercase tracking-wide text-amber-200 leading-none">
                      DAY
                    </div>
                    <div className="text-[10px] font-bold text-slate-300 leading-tight">
                      Clear Karachi Road
                    </div>
                  </button>

                  {/* 2. RAINY - Double Coins */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSelectWeather('rainy');
                    }}
                    className={`relative p-3 sm:p-4 rounded-2xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] ${
                      selectedWeather === 'rainy'
                        ? 'bg-gradient-to-b from-sky-400/30 via-blue-600/25 to-slate-950 border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.5)]'
                        : 'bg-slate-900/90 border-sky-500/45 hover:border-sky-300'
                    }`}
                  >
                    {selectedWeather === 'rainy' && (
                      <span className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow border-2 border-slate-950">
                        <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                      </span>
                    )}
                    <span className="text-2xl sm:text-3xl leading-none">🌧️</span>
                    <div className="font-display font-black text-sm sm:text-lg uppercase tracking-wide text-sky-200 leading-none">
                      RAINY
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-tight whitespace-nowrap shadow">
                      Double Coins
                    </span>
                  </button>

                  {/* 3. NIGHT */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSelectWeather('night');
                    }}
                    className={`relative p-3 sm:p-4 rounded-2xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] ${
                      selectedWeather === 'night'
                        ? 'bg-gradient-to-b from-indigo-500/35 via-purple-900/30 to-slate-950 border-indigo-300 shadow-[0_0_20px_rgba(129,140,248,0.5)]'
                        : 'bg-slate-900/90 border-slate-700/80 hover:border-indigo-400/60'
                    }`}
                  >
                    {selectedWeather === 'night' && (
                      <span className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow border-2 border-slate-950">
                        <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                      </span>
                    )}
                    <span className="text-2xl sm:text-3xl leading-none">🌙</span>
                    <div className="font-display font-black text-sm sm:text-lg uppercase tracking-wide text-indigo-200 leading-none">
                      NIGHT
                    </div>
                    <div className="text-[10px] font-bold text-indigo-200/85 leading-tight">
                      Headlight +30% Score
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar: [ ⬅️ BACK ] + [ ▶️ START RACE ] */}
            <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-slate-950/95 border-t border-white/10 grid grid-cols-[1fr_1.65fr] gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="h-12 sm:h-14 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-display font-black text-sm sm:text-lg uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>BACK</span>
              </button>

              <button
                type="button"
                onClick={handleDirectStart}
                className={`h-12 sm:h-14 rounded-2xl hover:brightness-110 border-2 text-white font-display font-black text-base sm:text-xl uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:translate-y-[2px] transition ${
                  setupMode === 'endless'
                    ? 'bg-gradient-to-b from-[#38BDF8] via-[#0284C7] to-[#1D4ED8] border-[#7DD3FC] shadow-[0_4px_0_#1E3A8A,0_0_24px_rgba(56,189,248,0.55)]'
                    : 'bg-gradient-to-b from-[#22C55E] via-[#16A34A] to-[#15803D] border-[#86EFAC] shadow-[0_4px_0_#14532D,0_0_24px_rgba(34,197,94,0.55)]'
                }`}
              >
                {setupMode === 'endless' ? (
                  <>
                    <InfinityIcon className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.8]" />
                    <span>START ENDLESS</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white stroke-white" />
                    <span>START RACE</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DAILY REWARD POPUP */}
      {activeModal === 'daily' && (
        <DailyRewardModal
          rewards={rewards}
          onClaimDaily={onClaimDaily}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* SPIN WHEEL POPUP (WITH 20 DIAMONDS + FREE + COINS SPIN) */}
      {activeModal === 'spin' && (
        <SpinWheelModal
          rewards={rewards}
          onSpinStarted={onSpinStarted}
          onSpinWon={onSpinWon}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* MISSIONS SCREEN POPUP */}
      {activeModal === 'missions' && (
        <MissionsModal
          missions={missions}
          walletCoins={rewards.walletCoins}
          onClaimDailyMission={onClaimDailyMission}
          onClaimWeeklyMission={onClaimWeeklyMission}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* PREMIUM SHOP MODAL */}
      {activeModal === 'shop' && (
        <ShopModal
          walletCoins={rewards.walletCoins}
          ownedBikes={rewards.ownedBikes}
          selectedBike={selectedBike}
          maxCompletedLevel={maxCompletedLevel}
          bonusInventory={rewards.bonusInventory}
          shop={shop}
          onSelectBike={onSelectBike}
          onBuyBike={onBuyShopBike}
          onBuySkin={onBuyShopSkin}
          onEquipSkin={onEquipShopSkin}
          onBuyPowerUp={onBuyShopPowerUp}
          onBuyStarterPack={onBuyStarterPack}
          onBuyLuckyBox={onBuyLuckyBox}
          onOpenFreeCoins={() => setActiveModal(dailyStatus.canClaimToday ? 'daily' : 'spin')}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* 7-TIER KARACHI RANK & CONQUEROR TOP-3 SEASON MODAL */}
      {activeModal === 'rank' && (
        <RankRoadmapModal
          totalScore={rank.totalScore}
          claimedRankIds={rank.claimedRankIds}
          conquerorSlots={conquerorSlots}
          conquerorSeasonScore={rank.conquerorSeasonScore}
          conquerorSlotNumber={rank.conquerorSlotNumber}
          conquerorSeasonTitles={rank.conquerorSeasonTitles}
          currentUserUid={profile.mode === 'firebase' ? profile.uid : null}
          playerName={profile.name}
          playerPhotoUrl={profile.photoUrl}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* 30-ACHIEVEMENT TROPHY & TITLES MODAL */}
      {activeModal === 'achievements' && (
        <AchievementsModal
          achievements={achievements}
          walletCoins={rewards.walletCoins}
          onApplyTitle={onApplyTitle}
          onClaimAchievement={onClaimAchievement}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* ROYAL PASS MODAL (2 TOP TABS: SEASON 1 LIVE 🟢 + UPCOMING SEASON 2 GOLDEN KING 🔒) */}
      {activeModal === 'battlepass' && (
        <BattlePassModal
          battlePass={battlePass}
          walletCoins={rewards.walletCoins}
          walletDiamonds={rareDiamonds}
          ownedBikes={rewards.ownedBikes}
          ownedSkins={shop.ownedSkins}
          rpMissions={rpMissionsList}
          initialSeasonTab={bpInitialSeasonTab}
          onBuyPremiumPass={onBuyPremiumPass}
          onEarlyUnlockMythicSuit={onEarlyUnlockMythicSuit}
          onClaimBpReward={onClaimBpReward}
          onClaimAllBpRewards={onClaimAllBpRewards}
          onClaimRpMission={onClaimRpMission}
          onOpenFreeCoins={() => setActiveModal(dailyStatus.canClaimToday ? 'daily' : 'spin')}
          onWatchVideoForDiamond={() => setRewardedAdOpen(true)}
          onTriggerConfetti={triggerConfetti}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* ==================== DIAMOND SHOP MODAL ==================== */}
      {activeModal === 'diamonds' && (
        <DiamondShopModal
          rareDiamonds={rareDiamonds}
          playerUidCode={
            myInviteCode ||
            generateCandidateInviteCode(profile.name, profile.uid || profile.name || 'GUEST', 0)
          }
          playerAuthUid={profile.uid || undefined}
          isPremiumPassActive={battlePass.isPremium}
          diamondToast={diamondToast}
          onWatchVideoForDiamond={() => setRewardedAdOpen(true)}
          onGooglePlayDiamondsPurchased={onGooglePlayDiamondsPurchased}
          onGooglePlayRoyalPassPurchased={onGooglePlayRoyalPassPurchased}
          onOpenBattlePass={() => openModal('battlepass')}
          onTriggerConfetti={triggerConfetti}
          onClose={closeModal}
        />
      )}

      {/* ==================== FIX 6: SEASON 2 GOLDEN KING PREVIEW MODAL (ALL GOLDEN + RP 25 FULL GOLDEN "KING" HELMET!) ==================== */}
      {activeModal === 'season2' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#231804] via-[#141008] to-[#090806] border-2 border-yellow-400 shadow-[0_0_50px_rgba(250,204,21,0.45)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-yellow-500/30 via-amber-400/25 to-yellow-600/30 border-b-2 border-yellow-400/60 flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 font-black text-[10px] uppercase tracking-wider mb-1">
                  <Sparkles className="w-3 h-3" />
                  ALL GOLDEN EDITION · COMING SOON
                </div>
                <h2 className="font-display font-black text-2xl sm:text-3xl uppercase text-yellow-300 tracking-tight leading-none drop-shadow">
                  SEASON 2: GOLDEN KING 👑
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close Season 2 Preview"
                className="w-9 h-9 rounded-full bg-slate-900/90 hover:bg-slate-800 border-2 border-yellow-400/60 flex items-center justify-center text-yellow-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 max-h-[66dvh] overflow-y-auto">
              <p className="text-xs text-amber-100/95 leading-relaxed">
                After Season 1 (<strong className="text-yellow-300">{daysRemaining} days left</strong>),{' '}
                <strong className="text-yellow-300">Season 2: Golden King</strong> arrives — all 4 rewards are{' '}
                <strong className="text-yellow-300">100% FULL GOLDEN</strong>:
              </p>

              {/* ALL 4 CARDS WITH GOLDEN BORDERS & ALL-GOLDEN CUSTOM ARTWORK (NO RED HELMET!) */}
              {SEASON_2_PREVIEW_ITEMS.map((item) => (
                <div
                  key={item.name}
                  className="relative p-3 rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/18 to-amber-900/35 border-2 border-yellow-400/80 shadow-[0_0_18px_rgba(250,204,21,0.2)] flex items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-b from-amber-950/90 to-black/95 border-2 border-yellow-300/80 flex items-center justify-center shrink-0">
                    <Season2GoldenIconArtwork kind={item.kind} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-black text-yellow-300 uppercase tracking-wider">
                      {item.tier}
                    </div>
                    <div className="font-display font-black text-base text-yellow-100 uppercase leading-tight">
                      {item.name}
                    </div>
                    <p className="text-[11px] text-amber-100/85 leading-snug mt-0.5">{item.desc}</p>
                  </div>
                  <div className="shrink-0 flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl bg-slate-950/90 border border-yellow-400/60 text-yellow-300">
                    <Lock className="w-4 h-4" />
                    <span className="text-[8.5px] font-black uppercase">LOCKED</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 pt-2 border-t border-yellow-500/30 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openModal('battlepass')}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 hover:brightness-105 text-slate-950 font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                Back to Season 1 Royal Pass
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-100 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIL INBOX MODAL */}
      {activeModal === 'mail' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-amber-400" />
                <h2 className="font-display font-black text-2xl uppercase tracking-wide">
                  Mail Inbox
                </h2>
                {unreadMailCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                    {unreadMailCount} New
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close Mail"
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 max-h-[60dvh] overflow-y-auto">
              {mails.map((mail) => (
                <div
                  key={mail.id}
                  onClick={() => handleMarkMailRead(mail.id)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    mail.unread
                      ? 'bg-amber-950/35 border-amber-400/50'
                      : 'bg-slate-950/60 border-slate-800 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 font-black text-[9px] uppercase">
                      {mail.badge}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {mail.sender} • {mail.time}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-white">{mail.title}</h3>
                    {mail.unread && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{mail.body}</p>
                </div>
              ))}
            </div>

            <div className="px-4 py-3 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between gap-2">
              {unreadMailCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllMailsRead}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Mark All Read
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-400 inline-flex items-center gap-1">
                  <Check className="w-4 h-4" /> All messages read
                </span>
              )}
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BELL NOTIFICATIONS & QUICK EVENTS / WEATHER / SEASON 2 PREVIEW MODAL */}
      {activeModal === 'notifications' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                <h2 className="font-display font-black text-2xl uppercase tracking-wide">
                  Events & Weather
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close Notifications"
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {/* Weather Switcher */}
              <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] font-black uppercase tracking-wider text-amber-300 mb-2">
                  Karachi Weather Mode
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'sunny', label: 'Sunny', icon: Sun, bonus: 'Classic' },
                      { id: 'rainy', label: 'Rainy', icon: CloudRain, bonus: '+20% XP' },
                      { id: 'night', label: 'Night', icon: Moon, bonus: '+30% XP' },
                    ] as const
                  ).map((w) => {
                    const Icon = w.icon;
                    const active = selectedWeather === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          onSelectWeather(w.id);
                        }}
                        className={`py-2 px-1.5 rounded-xl border flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[11px] font-black">{w.label}</span>
                        <span className="text-[9px] font-bold opacity-80">{w.bonus}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Season 2 Golden Preview Shortcut */}
              <button
                type="button"
                onClick={() => openModal('season2')}
                className="w-full p-3 rounded-2xl bg-gradient-to-r from-amber-600/30 via-yellow-500/20 to-amber-900/40 border-2 border-yellow-400/70 flex items-center justify-between cursor-pointer hover:brightness-110"
              >
                <div className="text-left">
                  <div className="font-black text-sm text-yellow-300">👑 Season 2: Golden King Preview</div>
                  <div className="text-[11px] text-amber-100/85">
                    View RP 25 Full Golden &quot;KING&quot; Helmet &amp; Mythic Suit!
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-yellow-300" />
              </button>

              {/* Achievements Shortcut */}
              <button
                type="button"
                onClick={() => openModal('achievements')}
                className="w-full p-3 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-sky-400/50 flex items-center justify-between cursor-pointer"
              >
                <div className="text-left">
                  <div className="font-black text-sm text-sky-300 flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    Achievements & Trophies
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {unclaimedAchievementsCount > 0
                      ? `${unclaimedAchievementsCount} trophy reward ready to claim!`
                      : 'Complete milestones for bonus Coins & titles'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Endless Mode Shortcut */}
              <button
                type="button"
                onClick={handleEndlessMode}
                className="w-full p-3 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-emerald-400/50 flex items-center justify-between cursor-pointer"
              >
                <div className="text-left">
                  <div className="font-black text-sm text-emerald-300 flex items-center gap-1.5">
                    <InfinityIcon className="w-4 h-4" />
                    Endless Karachi Highway
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {endlessUnlocked ? 'Unlocked — Race without distance limit!' : 'Complete Level 5 to unlock'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REAL FIREBASE FRIENDS MODAL (Invite Code + Copy/WhatsApp Share + Add Friend + Mutual Sync) */}
      {activeModal === 'friends' && (
        <FriendsModal
          isFirebaseUser={isFirebaseUser}
          myInviteCode={myInviteCode || (profile.uid ? generateCandidateInviteCode(profile.name, profile.uid, 0) : '')}
          myRiderProfile={myRiderProfile}
          friends={friends}
          friendsLoading={friendsLoading}
          friendsError={friendsError}
          incomingRaceInvites={incomingRaceInvites}
          onOpenLogin={() => setActiveModal('login')}
          onAcceptRaceInvite={() => {
            setSetupMode('level');
            setActiveModal('game-setup');
          }}
          onClose={closeModal}
        />
      )}

      {/* REAL CONNECTED LEADERBOARD MODAL (MISSION | ENDLESS | CONQUEROR TOP 3 + GUEST PLAYER TAG) */}
      {activeModal === 'leaderboard' && (
        <LeaderboardModal
          currentUserUid={profile.uid}
          currentPlayerName={profile.name}
          currentPlayerFlag={profile.flag}
          currentIsGuest={profile.mode === 'guest'}
          currentMissionsCompleted={totalMissionsCompleted}
          currentEndlessDistance={bestEndlessDistance}
          currentTotalScore={rank.totalScore}
          currentConquerorSeasonScore={rank.conquerorSeasonScore}
          currentConquerorSlotNumber={rank.conquerorSlotNumber}
          currentConquerorSeasonLabel={
            rank.equippedConquerorSeasonLabel ||
            rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
            ''
          }
          currentConquerorReachedAt={rank.conquerorReachedAt}
          currentPhotoUrl={profile.photoUrl}
          currentEquippedFrame={rank.equippedFrame}
          currentEquippedTitleId={achievements.equippedTitleId}
          initialTab="mission"
          onClose={closeModal}
        />
      )}

      {/* SETTINGS MODAL */}
      {activeModal === 'settings' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={() => {
            if (adminResetBusy) return;
            setLogoutConfirmOpen(false);
            setAdminResetStep('idle');
            setAdminPasswordInput('');
            setAdminResetError(null);
            closeModal();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <div
            className={`w-full ${
              isAdminAuthenticated && adminResetStep === 'payments' ? 'max-w-md' : 'max-w-xs'
            } rounded-3xl bg-white p-5 shadow-2xl border border-slate-100 text-slate-900`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3.5">
              <h2
                id="settings-title"
                className="font-display font-black text-3xl uppercase text-slate-900 tracking-tight"
              >
                Settings
              </h2>
              <button
                type="button"
                disabled={adminResetBusy}
                onClick={() => {
                  setLogoutConfirmOpen(false);
                  setAdminResetStep('idle');
                  setAdminPasswordInput('');
                  setAdminResetError(null);
                  closeModal();
                }}
                aria-label="Close Settings"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isAdminAuthenticated && adminResetStep === 'adminPanel' ? (
              <div className="space-y-2.5 py-1">
                <div className="flex items-center justify-center gap-1.5 text-center pb-0.5">
                  <Shield className="w-4 h-4 text-slate-800" />
                  <h3 className="font-extrabold text-base text-slate-900">Admin Panel</h3>
                </div>

                {/* 1. Admin Gift */}
                {onAdminGift && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setAdminResetError(null);
                      setAdminGiftSuccess(null);
                      setAdminResetStep('gift');
                    }}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-extrabold text-xs flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Gift className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Admin Gift</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-sky-600" />
                  </button>
                )}

                {/* 2. Payment Requests (with Red Badge) */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setAdminResetError(null);
                    setAdminGiftSuccess(null);
                    markAdminPaymentRequestsSeen();
                    setAdminResetStep('payments');
                  }}
                  className="relative w-full py-2.5 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-extrabold text-xs flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      {newPaymentRequestsCount > 0
                        ? `Payment Requests (${newPaymentRequestsCount})`
                        : 'Payment Requests'}
                    </span>
                  </span>
                  {newPaymentRequestsCount > 0 ? (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                      {newPaymentRequestsCount > 99 ? '99+' : newPaymentRequestsCount}
                    </span>
                  ) : pendingPaymentRequestsCount > 0 ? (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      {pendingPaymentRequestsCount} Pending
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-emerald-600" />
                  )}
                </button>

                {/* 3. Admin Reset */}
                {onAdminReset && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setAdminResetError(null);
                      setAdminGiftSuccess(null);
                      setAdminResetStep('confirm');
                    }}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold text-xs flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Admin Reset</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-rose-600" />
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setAdminResetStep('idle');
                      setAdminResetError(null);
                    }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      if (profile.uid) {
                        try {
                          sessionStorage.removeItem(`kbr_admin_session_${profile.uid}`);
                        } catch {
                          // Ignore storage errors
                        }
                      }
                      setIsAdminLoggedIn(false);
                      setAdminResetStep('idle');
                      setAdminResetError(null);
                    }}
                    className="py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Admin Logout
                  </button>
                </div>
              </div>
            ) : canShowAdminReset && adminResetStep === 'password' ? (
              <form
                className="space-y-3 py-1"
                onSubmit={async (e) => {
                  e.preventDefault();
                  sound.playTap();
                  setAdminResetError(null);
                  const valid = await verifyAdminResetPassword(adminPasswordInput);
                  if (!valid) {
                    setAdminResetError('Incorrect Admin Password.');
                    return;
                  }
                  setAdminPasswordInput('');
                  if (profile.uid) {
                    try {
                      sessionStorage.setItem(`kbr_admin_session_${profile.uid}`, '1');
                    } catch {
                      // Ignore storage errors
                    }
                  }
                  setIsAdminLoggedIn(true);
                  setAdminResetStep('adminPanel');
                }}
              >
                <div className="text-center">
                  <div className="w-10 h-10 mx-auto mb-1.5 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900">Admin Login</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enter Admin Password to open Admin Panel.
                  </p>
                </div>
                <input
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    if (adminResetError) setAdminResetError(null);
                  }}
                  placeholder="Admin Password"
                  autoComplete="off"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:border-slate-700"
                />
                {adminResetError && (
                  <p className="text-xs font-bold text-rose-600 text-center">{adminResetError}</p>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminResetStep('idle');
                      setAdminPasswordInput('');
                      setAdminResetError(null);
                    }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs cursor-pointer"
                  >
                    Login
                  </button>
                </div>
              </form>
            ) : isAdminAuthenticated && adminResetStep === 'payments' ? (
              <AdminPaymentRequestsView
                requests={adminPaymentRequests}
                loading={adminPaymentsLoading}
                loadError={adminPaymentsError}
                onRefresh={() => {
                  setAdminPaymentsLoading(true);
                  setAdminPaymentsError(null);
                  void fetchAdminPaymentRequests()
                    .then((items) => {
                      setAdminPaymentRequests(items);
                    })
                    .catch((err) => {
                      setAdminPaymentsError(
                        err instanceof Error ? err.message : 'Failed to load payment requests.'
                      );
                    })
                    .finally(() => {
                      setAdminPaymentsLoading(false);
                    });
                }}
                onLocalStatusChange={(requestId, nextStatus) => {
                  setAdminPaymentRequests((prev) =>
                    prev.map((item) =>
                      item.requestId === requestId ? { ...item, status: nextStatus } : item
                    )
                  );
                }}
                onApproved={onAdminPaymentApproved}
                onBack={() => {
                  setAdminResetStep('adminPanel');
                  setAdminResetError(null);
                }}
              />
            ) : isAdminAuthenticated && adminResetStep === 'gift' ? (
              <form
                className="space-y-3 py-1"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!onAdminGift) return;
                  sound.playTap();
                  setAdminResetError(null);
                  setAdminGiftSuccess(null);

                  const trimmedUid = giftUidInput.trim();
                  const parsedAmount = Math.floor(Number(giftDiamondInput));
                  if (!trimmedUid) {
                    setAdminResetError('Please enter a Player UID.');
                    return;
                  }
                  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
                    setAdminResetError('Please enter a valid Diamond Amount.');
                    return;
                  }

                  setAdminResetBusy(true);
                  try {
                    const res = await onAdminGift(trimmedUid, parsedAmount);
                    setAdminGiftSuccess(
                      `Sent +${res.addedDiamonds.toLocaleString()} 💎 to ${res.targetName} (Balance: ${res.newDiamonds.toLocaleString()} 💎)`
                    );
                    setGiftDiamondInput('');
                  } catch (err) {
                    setAdminResetError(
                      err instanceof Error ? err.message : 'Failed to send Diamonds.'
                    );
                  } finally {
                    setAdminResetBusy(false);
                  }
                }}
              >
                <div className="text-center">
                  <h3 className="font-extrabold text-base text-sky-700">Admin Gift</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Send Diamonds directly to a player account by UID.
                  </p>
                </div>

                <div className="space-y-2">
                  <div>
                    <label
                      htmlFor="admin-gift-uid"
                      className="block text-[11px] font-extrabold text-slate-700 mb-1"
                    >
                      1. Player UID
                    </label>
                    <input
                      id="admin-gift-uid"
                      type="text"
                      value={giftUidInput}
                      onChange={(e) => {
                        setGiftUidInput(e.target.value);
                        if (adminResetError) setAdminResetError(null);
                        if (adminGiftSuccess) setAdminGiftSuccess(null);
                      }}
                      placeholder="e.g. KHI-MIND-192"
                      autoComplete="off"
                      autoFocus
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono font-bold focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-gift-diamonds"
                      className="block text-[11px] font-extrabold text-slate-700 mb-1"
                    >
                      2. Diamond Amount
                    </label>
                    <input
                      id="admin-gift-diamonds"
                      type="number"
                      min={1}
                      max={10000000}
                      step={1}
                      value={giftDiamondInput}
                      onChange={(e) => {
                        setGiftDiamondInput(e.target.value);
                        if (adminResetError) setAdminResetError(null);
                        if (adminGiftSuccess) setAdminGiftSuccess(null);
                      }}
                      placeholder="e.g. 100"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {adminResetError && (
                  <p className="text-xs font-bold text-rose-600 text-center break-words">
                    {adminResetError}
                  </p>
                )}

                {adminGiftSuccess && (
                  <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-center break-words">
                    {adminGiftSuccess}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={adminResetBusy}
                    onClick={() => {
                      setAdminResetStep('adminPanel');
                      setAdminResetError(null);
                      setAdminGiftSuccess(null);
                      setGiftUidInput('');
                      setGiftDiamondInput('');
                    }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={adminResetBusy}
                    className="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                  >
                    {adminResetBusy ? 'Sending...' : 'Send Diamonds'}
                  </button>
                </div>
              </form>
            ) : isAdminAuthenticated && adminResetStep === 'confirm' ? (
              <div className="space-y-3 text-center py-1">
                <h3 className="font-extrabold text-base text-rose-700 leading-snug">
                  Are you sure? All player data will be deleted
                </h3>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  All Weekly Tournament scores, Leaderboard scores, Coins, Diamonds, and Test
                  Players will be reset to 0 / deleted. Game Design, Bikes, Maps, Ranks, Rewards,
                  and Targets will not be changed.
                </p>
                {adminResetError && (
                  <p className="text-xs font-bold text-rose-600 break-words">{adminResetError}</p>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={adminResetBusy}
                    onClick={() => {
                      setAdminResetStep('adminPanel');
                      setAdminResetError(null);
                    }}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={adminResetBusy}
                    onClick={async () => {
                      if (!onAdminReset) return;
                      sound.playTap();
                      setAdminResetBusy(true);
                      setAdminResetError(null);
                      try {
                        await onAdminReset();
                        setAdminResetStep('idle');
                        setAdminPasswordInput('');
                        closeModal();
                      } catch (err) {
                        setAdminResetError(
                          err instanceof Error ? err.message : 'Admin Reset failed.'
                        );
                      } finally {
                        setAdminResetBusy(false);
                      }
                    }}
                    className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                  >
                    {adminResetBusy ? 'Resetting...' : 'Yes, Delete All'}
                  </button>
                </div>
              </div>
            ) : logoutConfirmOpen ? (
              <div className="space-y-3 text-center py-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Cloud className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-base text-slate-900 leading-snug">
                  {profile.mode === 'firebase'
                    ? 'Data Saved to Cloud — Logout Now?'
                    : 'Guest Data Saved on Device — Logout Now?'}
                </h3>
                <p className="text-xs text-slate-500">
                  {profile.mode === 'firebase'
                    ? 'Logging out only clears your current session. Your Coins, Level, Bikes & Customizations remain safely saved in Firebase Cloud.'
                    : 'Logging out only clears your current session. Your Guest Coins, Level, Bikes & Customizations remain safely saved on this device.'}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => setLogoutConfirmOpen(false)}
                    className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={async () => {
                      sound.playTap();
                      setLoggingOut(true);
                      try {
                        if (profile.uid) {
                          try {
                            sessionStorage.removeItem(`kbr_admin_session_${profile.uid}`);
                          } catch {
                            // Ignore storage errors
                          }
                        }
                        setIsAdminLoggedIn(false);
                        setAdminResetStep('idle');
                        await onLogoutFirebase();
                        setLogoutConfirmOpen(false);
                        setActiveModal('login');
                      } finally {
                        setLoggingOut(false);
                      }
                    }}
                    className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                  >
                    {loggingOut ? 'Saving...' : 'Yes, Logout'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  {/* Clear Current Account Indicator */}
                  <div className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-black tracking-wide truncate">
                    {profile.mode === 'firebase'
                      ? `Current Account: ${profile.provider === 'facebook' ? 'Facebook' : 'Google'} - ${profile.name}`
                      : 'Current Account: Guest'}
                  </div>

                  {profile.mode === 'firebase' ? (
                    <>
                      <div className="flex items-center gap-2">
                        <ProfileFrameAvatar
                          photoUrl={profile.photoUrl}
                          name={profile.name || profileInitial}
                          frameId={rank.equippedFrame}
                          conquerorSeasonLabel={
                            rank.equippedConquerorSeasonLabel ||
                            rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
                            undefined
                          }
                          size="xs"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-slate-900 truncate">
                            {profile.email || profile.name}
                          </div>
                          <div className="text-[11px] font-extrabold flex items-center gap-1.5 mt-0.5">
                            {cloudSyncStatus === 'offline' ? (
                              <span className="text-rose-700 inline-flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                <CloudOff className="w-3.5 h-3.5" /> Offline - Check Your Internet
                              </span>
                            ) : (
                              <span className="text-emerald-700 inline-flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                <Cloud className="w-3.5 h-3.5" /> Firebase Cloud Save ON
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => openModal('login')}
                          className="py-2 px-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-[11px] cursor-pointer"
                        >
                          Switch Account
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setLogoutConfirmOpen(true);
                          }}
                          className="py-2 px-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>LOGOUT</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        👤 {profile.name} {profile.flag}
                      </div>
                      <div className="text-[10.5px] font-bold text-sky-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                        <span>Saved Locally on Device (Separate from Google)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => openModal('login')}
                          className="py-2 px-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:brightness-105 text-white font-black text-[11px] cursor-pointer shadow-xs"
                        >
                          Google Login
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setLogoutConfirmOpen(true);
                          }}
                          className="py-2 px-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>LOGOUT</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileInitialTab('profile');
                      openModal('profile');
                    }}
                    className="py-2.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-emerald-700" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileInitialTab('garage');
                      openModal('profile');
                    }}
                    className="py-2.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bike className="w-3.5 h-3.5 text-amber-600" />
                    <span>My Gear</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => openModal('how')}
                    className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
                    <span>How To Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal('season2')}
                    className="py-2 px-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>👑 S2 Preview</span>
                  </button>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2">
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-rose-600" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-emerald-600" />
                    )}
                    <span className="text-xs font-extrabold text-slate-900">Game Sound</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`px-3 py-1 rounded-xl font-black text-xs cursor-pointer transition-colors ${
                      muted
                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {muted ? 'OFF' : 'ON'}
                  </button>
                </div>

                <PWAInstallButton />

                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-3d-green mt-1 w-full min-h-[44px] rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-sm cursor-pointer"
                >
                  Done
                </button>

                {canShowAdminReset && (
                  <div className="pt-1 flex items-center justify-center">
                    {isAdminAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setAdminResetError(null);
                          setAdminGiftSuccess(null);
                          setAdminResetStep('adminPanel');
                        }}
                        className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-extrabold text-xs cursor-pointer transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5 text-slate-700" />
                        <span>Admin</span>
                        {newPaymentRequestsCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-black flex items-center justify-center shadow-xs">
                            {newPaymentRequestsCount > 99 ? '99+' : newPaymentRequestsCount}
                          </span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setAdminPasswordInput('');
                          setAdminResetError(null);
                          setAdminGiftSuccess(null);
                          setAdminResetStep('password');
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Admin Login
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REAL FIREBASE LOGIN MODAL (Google + Facebook + Guest) */}
      {activeModal === 'login' && (
        <LoginModal
          profile={profile}
          allowClose={profile.hasChosenAccount}
          onFirebaseAuthSuccess={async (user) => {
            await onFirebaseAuthSuccess(user);
            setActiveModal(null);
          }}
          onContinueAsGuest={async (name, flag) => {
            await onContinueAsGuest(name, flag);
            setActiveModal(null);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* PROFILE & UNIVERSAL MY COLLECTION / GARAGE MODAL */}
      {activeModal === 'profile' && (
        <ProfileAndGarageModal
          initialTab={profileInitialTab}
          profile={profile}
          playerUidCode={
            myInviteCode ||
            generateCandidateInviteCode(profile.name, profile.uid || profile.name || 'GUEST', 0)
          }
          playerLevel={playerLevel}
          cloudSyncStatus={cloudSyncStatus}
          highScore={highScore}
          maxCompletedLevel={maxCompletedLevel}
          walletCoins={rewards.walletCoins}
          diamonds={rewards.diamonds ?? 0}
          ownedBikes={rewards.ownedBikes}
          selectedBike={selectedBike}
          shop={shop}
          rank={rank}
          battlePass={battlePass}
          achievements={achievements}
          bikeCustomState={bikeCustomState}
          onBuyBikeCustomOption={onBuyBikeCustomOption}
          onSaveBikeCustom={onSaveBikeCustom}
          onUpdateProfile={onUpdateProfile}
          onSelectBike={onSelectBike}
          onBuyBike={onBuyShopBike}
          onEquipSkin={onEquipShopSkin}
          onBuySkin={onBuyShopSkin}
          onEquipHelmet={onEquipBpHelmet}
          onBuyHelmet={onBuyCollectionHelmet}
          onEquipJacket={onEquipBpJacket}
          onBuyJacket={onBuyCollectionJacket}
          onEquipCharacterSkin={onEquipCharacterSkin}
          onBuyCharacterSkin={onBuyCollectionCharacterSkin}
          onEquipTrail={onEquipBpTrail}
          onBuyTrail={onBuyCollectionTrail}
          onEquipProfileFrame={onEquipProfileFrame}
          onApplyTitle={onApplyTitle}
          onClaimAchievement={onClaimAchievement}
          onTriggerConfetti={triggerConfetti}
          onOpenLogin={() => openModal('login')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* WEEKLY TOURNAMENT MODAL (Monday 12:00 AM - Sunday 12:00 AM · Live Firebase Leaderboard) */}
      {activeModal === 'tournament' && (
        <WeeklyTournamentModal
          profile={profile}
          lastWeekWinnerName={lastWeekWinnerName}
          entries={tournamentEntries}
          loading={tournamentLoading}
          errorMsg={tournamentError}
          onWeekChanged={onTournamentWeekChanged}
          onOpenLogin={() => openModal('login')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* CELEBRATION CONFETTI BURST */}
      <ConfettiBurst triggerKey={confettiKey} />

      {/* HOW TO PLAY MODAL */}
      {activeModal === 'how' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-xs"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2
                id="how-to-play-title"
                className="font-display font-black text-3xl uppercase text-[#15803D] tracking-tight"
              >
                How To Play
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close How To Play"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              Swipe anywhere on mobile or use Arrow keys / A-D on PC to control your bike across 4 Karachi lanes:
            </p>

            <div className="space-y-2.5 mb-5">
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <ArrowLeft className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-slate-900">Swipe Left / Right</div>
                  <div className="text-xs text-slate-500">Switch cleanly across all 4 lanes</div>
                </div>
                <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ArrowUp className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Swipe Up</div>
                  <div className="text-xs text-slate-500">Jump your bike over road barriers</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <ArrowDown className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Swipe Down</div>
                  <div className="text-xs text-slate-500">Brake or fast-land from a jump</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="btn-3d-green w-full min-h-[48px] rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-base cursor-pointer transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* HIGH SCORE MODAL */}
      {activeModal === 'score' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-xs"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="high-score-title"
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2
                id="high-score-title"
                className="font-display font-black text-3xl uppercase text-amber-600 tracking-tight"
              >
                High Score
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close High Score"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 my-2 rounded-2xl bg-amber-50 border border-amber-200">
              <Trophy className="w-10 h-10 text-amber-500 mx-auto mb-2" />
              <div className="font-display font-black text-6xl text-slate-900 tabular-nums leading-none">
                {highScore}
              </div>
              <p className="text-xs text-slate-500 mt-2 px-3">
                Saved automatically on this device.
              </p>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="btn-3d-yellow mt-4 w-full min-h-[48px] rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-900 font-extrabold text-base cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ENDLESS MODE LOCKED MODAL */}
      {activeModal === 'endless-locked' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-xs"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="endless-locked-title"
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <h2
              id="endless-locked-title"
              className="font-display font-black text-3xl uppercase text-slate-900 tracking-tight"
            >
              Endless Mode Locked
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Complete all 5 Karachi levels (Saddar to Super Highway) to earn your{' '}
              <span className="font-extrabold text-amber-700">Champion</span> badge and unlock
              unlimited Endless Mode!
            </p>
            <button
              type="button"
              onClick={() => {
                closeModal();
                handleDirectStart();
              }}
              className="btn-3d-green mt-5 w-full min-h-[48px] rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-base cursor-pointer transition-colors"
            >
              Play Level Mode
            </button>
          </div>
        </div>
      )}

      {/* AD #2: REWARDED VIDEO AD MODAL (SEPARATE AD UNIT ID — +1 DIAMOND ONLY ON FULL WATCH) */}
      <RewardedVideoAdModal
        open={rewardedAdOpen}
        onRewardEarned={() => {
          onRewardedDiamondAdEarned();
          triggerConfetti();
          setDiamondToast('+1 💎 Diamond added to your balance!');
        }}
        onClosedEarly={() => {
          setDiamondToast('Video closed early — 0 Diamonds earned.');
        }}
        onClose={() => setRewardedAdOpen(false)}
      />
    </div>
  );
};
