import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Crown,
  Flame,
  Fuel,
  Gem,
  Gift,
  Heart,
  Lock,
  Magnet,
  Shield,
  Sparkles,
  Target,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  BattlePassState,
  BpLevelSpec,
  BpRewardSpec,
  MAX_BP_LEVEL,
  MYTHIC_SUIT_EARLY_DIAMOND_COST,
  PREMIUM_PASS_DIAMOND_COST,
  PREMIUM_PLUS_25_DIAMOND_COST,
  RpMissionWithProgress,
  SEASON_1_LEVELS,
  SEASON_TOTAL_DIAMONDS,
  countClaimableBpRewards,
  getBpLevelInfo,
  getDuplicateReplacementCoins,
  getSeasonCountdown,
} from '../game/battlePass';
import { BikeId, getBikeConfig, normalizeBikeId } from '../game/config';
import { sound } from '../game/sound';
import { CoinRainOverlay } from './CoinEffects';

interface BattlePassModalProps {
  battlePass: BattlePassState;
  walletCoins: number;
  walletDiamonds: number;
  ownedBikes?: BikeId[];
  ownedSkins?: string[];
  rpMissions: RpMissionWithProgress[];
  initialSeasonTab?: 's1' | 's2';
  onBuyPremiumPass: (with25Levels?: boolean, payWithDiamonds?: boolean) => boolean;
  onEarlyUnlockMythicSuit?: () => boolean;
  onOpenSeason2Preview?: () => void;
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
  onOpenFreeCoins: () => void;
  onWatchVideoForDiamond?: () => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

/** Custom 24K All-Golden Artwork for Season 2 Upcoming Cards (RP 25 Helmet, RP 50 Name Plate, RP 75 Bike, RP 100 Mythic Suit) */
const Season2GoldenArtwork: React.FC<{ kind: 'helmet' | 'plate' | 'bike' | 'suit'; large?: boolean }> = ({
  kind,
  large = false,
}) => {
  const sizeCls = large
    ? 'w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]'
    : 'w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]';

  if (kind === 'helmet') {
    // RP 25: FULL GOLDEN Helmet, Golden Visor, "KING" inscribed on back — ZERO red!
    return (
      <svg viewBox="0 0 72 72" className={sizeCls}>
        <defs>
          <linearGradient id="bpS2GoldShell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="32%" stopColor="#FACC15" />
            <stop offset="68%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id="bpS2GoldVisor" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r="33" fill="rgba(250,204,21,0.14)" stroke="#FACC15" strokeWidth="1.4" strokeOpacity="0.65" />
        <path d="M24 17 L28 10 L36 15 L44 10 L48 17 Z" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
        <path
          d="M14 40 C14 22 25 14 38 14 C52 14 60 24 60 39 C60 49 54 57 44 58 L24 58 C17 57 14 49 14 40 Z"
          fill="url(#bpS2GoldShell)"
          stroke="#FEF9C3"
          strokeWidth="1.8"
        />
        <path d="M22 22 C28 17 38 16 47 20" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        <path
          d="M39 27 L58 29 C59 35 58 41 54 44 L39 42 C37 37 37 31 39 27 Z"
          fill="url(#bpS2GoldVisor)"
          stroke="#FEF9C3"
          strokeWidth="1.4"
        />
        <line x1="43" y1="30" x2="53" y2="33" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <rect x="16.5" y="34" width="19" height="10" rx="2.5" fill="#451A03" fillOpacity="0.86" stroke="#FEF08A" strokeWidth="0.9" />
        <text x="26" y="41.4" textAnchor="middle" fill="#FEF08A" fontSize="6.6" fontWeight="900" fontFamily="sans-serif" letterSpacing="0.5">
          KING
        </text>
      </svg>
    );
  }

  if (kind === 'plate') {
    // RP 50: GOLDEN NAME PLATE
    return (
      <svg viewBox="0 0 72 72" className={sizeCls}>
        <defs>
          <linearGradient id="bpS2PlateGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <rect x="6" y="18" width="60" height="36" rx="7" fill="url(#bpS2PlateGold)" stroke="#FEF9C3" strokeWidth="2.2" />
        <rect x="10" y="22" width="52" height="28" rx="4" fill="#2A1703" stroke="#FDE047" strokeWidth="1.2" />
        <path d="M29 25 L32 21 L36 24 L40 21 L43 25 Z" fill="#FACC15" />
        <text x="36" y="37" textAnchor="middle" fill="#FEF08A" fontSize="9.5" fontWeight="900" fontFamily="sans-serif" letterSpacing="0.8">
          KING-S2
        </text>
        <text x="36" y="45.5" textAnchor="middle" fill="#F59E0B" fontSize="5.4" fontWeight="800" fontFamily="sans-serif" letterSpacing="1">
          GOLDEN PLATE
        </text>
      </svg>
    );
  }

  if (kind === 'bike') {
    // RP 75: GOLDEN BIKE
    return (
      <svg viewBox="0 0 72 72" className={sizeCls}>
        <defs>
          <linearGradient id="bpS2BikeGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <ellipse cx="36" cy="59" rx="28" ry="4" fill="rgba(250,204,21,0.28)" />
        <circle cx="17" cy="48" r="10.5" fill="#18120B" stroke="#FACC15" strokeWidth="2.8" />
        <circle cx="17" cy="48" r="4.5" fill="#FEF08A" />
        <circle cx="55" cy="48" r="10.5" fill="#18120B" stroke="#FACC15" strokeWidth="2.8" />
        <circle cx="55" cy="48" r="4.5" fill="#FEF08A" />
        <path d="M13 33 L32 35 L46 21 L60 28 L51 45 L30 45 Z" fill="url(#bpS2BikeGold)" stroke="#FEF9C3" strokeWidth="1.8" />
        <line x1="28" y1="45" x2="11" y2="41" stroke="#FEF9C3" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="59" cy="28" r="3.4" fill="#FFFFFF" />
      </svg>
    );
  }

  // RP 100: MYTHIC GOLDEN SUIT
  return (
    <svg viewBox="0 0 80 80" className={sizeCls}>
      <defs>
        <linearGradient id="bpS2SuitGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="35%" stopColor="#FACC15" />
          <stop offset="75%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="rgba(250,204,21,0.16)" stroke="#FDE047" strokeWidth="1.8" strokeDasharray="4 3" />
      {/* Crown above suit */}
      <path d="M27 17 L32 8 L40 14 L48 8 L53 17 Z" fill="#FEF08A" stroke="#B45309" strokeWidth="1.4" />
      {/* Royal Armored Mythic Suit Torso & Shoulders */}
      <path
        d="M22 22 L40 28 L58 22 L70 34 L62 47 L56 41 L56 68 L24 68 L24 41 L18 47 L10 34 Z"
        fill="url(#bpS2SuitGold)"
        stroke="#FEF9C3"
        strokeWidth="2"
      />
      {/* Chest Gold Emblem */}
      <path d="M31 35 L40 29 L49 35 L46 47 L34 47 Z" fill="#451A03" stroke="#FEF08A" strokeWidth="1.6" />
      <text x="40" y="42.5" textAnchor="middle" fill="#FEF08A" fontSize="7.5" fontWeight="900" fontFamily="sans-serif">
        S2
      </text>
      {/* Royal Belt */}
      <rect x="24" y="54" width="32" height="5" fill="#451A03" stroke="#FDE047" strokeWidth="1" />
      <rect x="35" y="53" width="10" height="7" rx="1.5" fill="#FEF08A" />
    </svg>
  );
};

/**
 * Large, crisp, zero-lag SVG bike illustration for MEGA REWARD milestones (RP 25, 50, 75, 100)
 */
const MegaBikeIllustration: React.FC<{ bikeId: BikeId; large?: boolean }> = ({
  bikeId,
  large = false,
}) => {
  const cfg = getBikeConfig(bikeId);
  const isGoldKing = cfg.id === 'valkyrie' || cfg.isGoldKing;
  const isSuper = cfg.bodyStyle === 'superbike' || cfg.bodyStyle === 'gold-king' || cfg.bodyStyle === 'sport';

  return (
    <div
      className={`relative w-full flex items-center justify-center rounded-xl overflow-hidden border ${
        isGoldKing
          ? 'bg-gradient-to-b from-amber-500/30 via-yellow-900/40 to-black/90 border-yellow-300/70'
          : 'bg-gradient-to-b from-slate-800/80 via-slate-900/95 to-black/95 border-amber-400/40'
      } ${large ? 'h-[78px]' : 'h-[62px]'}`}
    >
      {/* Subtle radial spotlight behind bike */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isGoldKing
            ? 'radial-gradient(circle at 50% 55%, rgba(250,204,21,0.38) 0%, rgba(0,0,0,0) 70%)'
            : 'radial-gradient(circle at 50% 55%, rgba(251,146,60,0.25) 0%, rgba(0,0,0,0) 70%)',
        }}
      />
      <svg
        viewBox="0 0 140 68"
        className={`${large ? 'h-[70px]' : 'h-[56px]'} w-auto drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)]`}
      >
        {/* Floor turntable shadow */}
        <ellipse cx="70" cy="60" rx="52" ry="5.5" fill="rgba(0,0,0,0.75)" />
        <ellipse
          cx="70"
          cy="60"
          rx="44"
          ry="3.5"
          fill="none"
          stroke={isGoldKing ? '#FACC15' : cfg.wheelAccent}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Rear Wheel */}
        <circle cx="32" cy="48" r="14" fill="#090D16" stroke="#334155" strokeWidth="3" />
        <circle cx="32" cy="48" r="9" fill="#111827" stroke={cfg.wheelAccent} strokeWidth="2" />
        <circle cx="32" cy="48" r="3" fill="#E2E8F0" />

        {/* Front Wheel */}
        <circle cx="108" cy="48" r="14" fill="#090D16" stroke="#334155" strokeWidth="3" />
        <circle cx="108" cy="48" r="9" fill="#111827" stroke={cfg.wheelAccent} strokeWidth="2" />
        <circle cx="108" cy="48" r="3" fill="#E2E8F0" />

        {/* Swingarm & Engine Block */}
        <line x1="32" y1="48" x2="62" y2="44" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="54" y="34" width="26" height="15" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1.4" />

        {/* Exhaust */}
        <path
          d={isSuper ? 'M60 44 L26 35' : 'M62 46 L22 45'}
          stroke={isGoldKing ? '#FDE047' : '#CBD5E1'}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Front Inverted Forks */}
        <line
          x1="108"
          y1="48"
          x2="92"
          y2="18"
          stroke={isGoldKing || cfg.bikeClass === 'S' || cfg.bikeClass === 'A' ? '#FACC15' : '#CBD5E1'}
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {/* Fairing & Sculpted Tank */}
        <path
          d={
            isSuper
              ? 'M22 26 L54 30 L72 19 L106 25 L95 45 L58 45 L34 34 Z'
              : 'M24 28 L54 31 L72 21 L96 25 L86 38 L56 38 L28 33 Z'
          }
          fill={cfg.primaryColor}
          stroke={isGoldKing ? '#FEF9C3' : cfg.secondaryColor}
          strokeWidth="1.6"
        />

        {/* Windscreen */}
        {isSuper && (
          <path d="M72 19 L94 14 L106 25 Z" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" opacity="0.88" />
        )}

        {/* Racing Stripe */}
        <line x1="100" y1="27" x2="58" y2="40" stroke={cfg.stripeColor} strokeWidth="2.8" strokeLinecap="round" />

        {/* Seat */}
        <path d="M28 25 L56 29 L53 33 L30 30 Z" fill="#090D16" />

        {/* Bright Headlight Glow */}
        <circle cx="106" cy="26" r="4" fill="#FEF08A" />
        <circle cx="106" cy="26" r="7" fill="#FEF08A" opacity="0.28" />

        {/* Rear Taillight */}
        <circle cx="24" cy="27" r="2.5" fill="#EF4444" />
      </svg>
    </div>
  );
};

/** Compact iconic visual badge for regular RP rewards (RP 1-99) */
const CompactRewardIcon: React.FC<{ reward: BpRewardSpec; isPremium: boolean }> = ({
  reward,
  isPremium,
}) => {
  if (reward.kind === 'diamonds') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 border border-cyan-100/90 shadow-[0_0_12px_rgba(56,189,248,0.6)] flex items-center justify-center shrink-0">
        <Gem className="w-5 h-5 text-white drop-shadow" />
      </div>
    );
  }
  if (reward.kind === 'coins') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 border border-yellow-100/90 shadow-md flex items-center justify-center shrink-0">
        <Coins className="w-5 h-5 text-amber-950" />
      </div>
    );
  }
  if (reward.kind === 'powerup') {
    if (reward.powerupKey === 'shield') {
      return (
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 border border-yellow-200/80 flex items-center justify-center text-white shadow-md shrink-0">
          <Shield className="w-5 h-5" />
        </div>
      );
    }
    if (reward.powerupKey === 'nitro') {
      return (
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-orange-600 border border-orange-200/80 flex items-center justify-center text-white shadow-md shrink-0">
          <Flame className="w-5 h-5" />
        </div>
      );
    }
    if (reward.powerupKey === 'magnet') {
      return (
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 border border-sky-200/80 flex items-center justify-center text-white shadow-md shrink-0">
          <Magnet className="w-5 h-5" />
        </div>
      );
    }
    if (reward.powerupKey === 'extraHeart') {
      return (
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 border border-pink-200/80 flex items-center justify-center text-white shadow-md shrink-0">
          <Heart className="w-5 h-5 fill-white" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 border border-emerald-200/80 flex items-center justify-center text-white shadow-md shrink-0">
        <Fuel className="w-5 h-5" />
      </div>
    );
  }
  if (reward.kind === 'horn') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-600 border border-yellow-100/80 flex items-center justify-center text-slate-950 shadow-md shrink-0">
        <Volume2 className="w-5 h-5" />
      </div>
    );
  }
  if (reward.kind === 'xp_card') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 border border-fuchsia-200/80 flex items-center justify-center text-white shadow-md shrink-0">
        <Zap className="w-5 h-5 fill-yellow-300 text-yellow-200" />
      </div>
    );
  }
  if (reward.kind === 'unlimited_petrol') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 border border-emerald-200/80 flex items-center justify-center text-white shadow-md shrink-0">
        <Fuel className="w-5 h-5" />
      </div>
    );
  }
  if (reward.kind === 'helmet') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 border border-yellow-200/80 flex items-center justify-center text-lg shadow-md shrink-0">
        {reward.helmetId === 'king-crown-helmet' ? '👑' : '⛑️'}
      </div>
    );
  }
  if (reward.kind === 'trail') {
    const trailBg =
      reward.trailId === 'rainbow-trail'
        ? 'bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-400 to-sky-500'
        : reward.trailId === 'diamond-trail'
          ? 'bg-gradient-to-br from-cyan-200 via-white to-sky-400 text-sky-950'
          : reward.trailId === 'small-trail'
            ? 'bg-gradient-to-br from-sky-400 to-blue-600 text-white'
            : 'bg-gradient-to-br from-yellow-400 via-orange-500 to-red-600 text-white';
    return (
      <div className={`w-10 h-10 rounded-xl border border-white/80 flex items-center justify-center shadow-md shrink-0 ${trailBg}`}>
        <Sparkles className="w-5 h-5" />
      </div>
    );
  }
  if (reward.kind === 'jacket') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-red-600 to-slate-900 border border-amber-300/80 flex items-center justify-center text-white shadow-md shrink-0">
        <Crown className="w-5 h-5 text-yellow-300" />
      </div>
    );
  }
  return (
    <div
      className={`w-10 h-10 rounded-xl border border-amber-200/80 flex items-center justify-center text-white shadow-md shrink-0 ${
        isPremium
          ? 'bg-gradient-to-br from-amber-500 via-orange-600 to-rose-700'
          : 'bg-gradient-to-br from-emerald-500 to-teal-700'
      }`}
    >
      {reward.dragonSkin || reward.kind === 'dragon' ? '🐉' : <Sparkles className="w-5 h-5" />}
    </div>
  );
};

export const BattlePassModal: React.FC<BattlePassModalProps> = ({
  battlePass,
  walletCoins: _walletCoins,
  walletDiamonds,
  ownedBikes = [],
  ownedSkins = [],
  rpMissions,
  initialSeasonTab = 's1',
  onBuyPremiumPass,
  onEarlyUnlockMythicSuit,
  onClaimBpReward,
  onClaimAllBpRewards,
  onClaimRpMission,
  onOpenFreeCoins,
  onWatchVideoForDiamond,
  onTriggerConfetti,
  onClose,
}) => {
  const [seasonTab, setSeasonTab] = useState<'s1' | 's2'>(initialSeasonTab);
  const [activeTab, setActiveTab] = useState<'rewards' | 'missions'>('rewards');
  const [coinRainKey, setCoinRainKey] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [s2LockNotice, setS2LockNotice] = useState<string | null>(null);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [lowFundsMsg, setLowFundsMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const levelColRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const toastTimerRef = useRef<number | null>(null);

  // Live 1-second countdown ticker for Season 2 Golden King launch
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const bpInfo = getBpLevelInfo(battlePass.xp);
  const seasonCountdown = useMemo(
    () => getSeasonCountdown(battlePass.seasonStartedAt, nowMs),
    [battlePass.seasonStartedAt, nowMs]
  );

  const claimableRewardsCount = useMemo(() => countClaimableBpRewards(battlePass), [battlePass]);
  const claimableMissionsCount = useMemo(
    () => rpMissions.filter((m) => m.canClaim).length,
    [rpMissions]
  );

  const handleLockedS2CardClick = () => {
    sound.playDuck();
    setS2LockNotice('Currently Locked - Unlocks when Season 1 ends');
    showToast('🔒 Currently Locked - Unlocks when Season 1 ends');
  };

  // Smoothly scroll to current RP level when opening rewards tab
  useEffect(() => {
    if (activeTab !== 'rewards') return;
    const t = window.setTimeout(() => {
      const el = levelColRefs.current[bpInfo.level];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }, 150);
    return () => window.clearTimeout(t);
  }, [activeTab, bpInfo.level]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  };

  const scrollToLevel = (lv: number) => {
    sound.playTap();
    setActiveTab('rewards');
    window.setTimeout(() => {
      const el = levelColRefs.current[lv];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }, 50);
  };

  const isRewardDuplicateOwned = (reward: BpRewardSpec): boolean => {
    if (reward.bikeId && ownedBikes.some((id) => normalizeBikeId(id) === normalizeBikeId(reward.bikeId!))) {
      return true;
    }
    if (reward.skinId && ownedSkins.includes(reward.skinId)) return true;
    if (reward.helmetId && battlePass.ownedHelmets.includes(reward.helmetId)) return true;
    if (reward.trailId && battlePass.ownedTrails.includes(reward.trailId)) return true;
    if (reward.jacketId && battlePass.cosmetics.jacket === reward.jacketId) return true;
    if (reward.hornId && battlePass.cosmetics.horn === reward.hornId) return true;
    if ((reward.dragonSkin || reward.kind === 'dragon') && battlePass.cosmetics.dragonSkin) return true;
    return false;
  };

  const handlePurchasePremium = (with25Levels: boolean) => {
    if (battlePass.isPremium) return;
    // Premium Royal Pass is strictly Diamonds-only (300 Diamonds — No Coins!)
    const dCost = with25Levels ? PREMIUM_PLUS_25_DIAMOND_COST : PREMIUM_PASS_DIAMOND_COST;
    if (walletDiamonds < dCost) {
      sound.playDuck();
      setLowFundsMsg(
        `Not Enough Diamonds! Premium Royal Pass needs ${dCost} 💎 (You have: ${walletDiamonds} 💎). Get Diamonds from Diamond Shop, Daily Rewards (+2 💎), Missions (+4 💎), Watch Video (+1 💎), or Endless 1000m (+1 💎)!`
      );
      return;
    }

    const ok = onBuyPremiumPass(with25Levels, true);
    if (ok) {
      sound.playRewardCelebration();
      onTriggerConfetti();
      setCoinRainKey((k) => k + 1);
      setUnlockModalOpen(false);
      setLowFundsMsg(null);
      showToast(
        with25Levels
          ? '💎 DIAMOND PREMIUM + 25 LEVELS ACTIVE! Claim everything up to RP 25 now!'
          : `💎 PREMIUM ROYAL PASS ACTIVE (${PREMIUM_PASS_DIAMOND_COST} 💎) — All 100 Premium Rewards Unlocked!`
      );
      if (with25Levels) {
        scrollToLevel(25);
      }
    }
  };

  const handleEarlyUnlockMythic = () => {
    if (battlePass.mythicSuitEarlyUnlocked || !onEarlyUnlockMythicSuit) return;
    if (walletDiamonds < MYTHIC_SUIT_EARLY_DIAMOND_COST) {
      sound.playDuck();
      showToast(
        `Mythic Suit Early Unlock requires ${MYTHIC_SUIT_EARLY_DIAMOND_COST} 💎 Diamonds (You have: ${walletDiamonds} 💎).`
      );
      return;
    }
    const ok = onEarlyUnlockMythicSuit();
    if (ok) {
      sound.playRewardCelebration();
      onTriggerConfetti();
      setCoinRainKey((k) => k + 1);
      showToast('💎 MYTHIC SUIT (RP 100) + KING CROWN + VALKYRIE EARLY UNLOCKED!');
    }
  };

  const handleClaimSingle = (lv: number, track: 'free' | 'premium') => {
    const res = onClaimBpReward(lv, track);
    if (!res.ok) return;
    sound.playRewardCelebration();
    onTriggerConfetti();
    if (res.isCoins) setCoinRainKey((k) => k + 1);
    showToast(`Congratulations! ${res.rewardTitle} saved to your Garage / Wallet!`);
  };

  const handleClaimAll = () => {
    if (claimableRewardsCount <= 0) {
      sound.playTap();
      showToast('No new rewards ready to claim right now. Play races or complete RP Missions!');
      return;
    }
    const res = onClaimAllBpRewards();
    if (res.count > 0) {
      sound.playRewardCelebration();
      onTriggerConfetti();
      if (res.totalCoins > 0) setCoinRainKey((k) => k + 1);
      const bikeText = res.unlockedBikes.length > 0 ? ` + ${res.unlockedBikes.length} Bike Saved in Garage!` : '';
      showToast(`🎁 ${res.count} Rewards Claimed! (+${res.totalCoins.toLocaleString()} Coins${bikeText})`);
    }
  };

  const handleClaimMission = (mission: RpMissionWithProgress) => {
    if (!mission.canClaim) return;
    const ok = onClaimRpMission(mission);
    if (ok) {
      sound.playMissionComplete();
      onTriggerConfetti();
      showToast(`+${mission.xpReward} RP XP Claimed! (${mission.title})`);
    }
  };

  const dailyMissions = rpMissions.filter((m) => m.category === 'daily');
  const weeklyMissions = rpMissions.filter((m) => m.category === 'weekly');
  const seasonMissions = rpMissions.filter((m) => m.category === 'season');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-3 bg-black/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="royalpass-title"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
    >
      {/* Main Full-Premium Dark Black + Golden Royal Pass Shell */}
      <div
        className="relative w-full max-w-5xl h-[96dvh] rounded-3xl bg-gradient-to-b from-[#0C0B10] via-[#100E16] to-[#07070A] border-2 border-amber-400/75 shadow-[0_0_55px_rgba(245,158,11,0.38)] text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <CoinRainOverlay triggerKey={coinRainKey} />

        {/* ==================== TOP BAR: ONLY 2 FULL-TEXT SEASON TABS (ZERO COINS / DIAMONDS BOXES!) ==================== */}
        <div className="shrink-0 px-2.5 sm:px-4 py-2.5 bg-[#09080E] border-b border-amber-400/40 flex items-center gap-1.5 sm:gap-2.5">
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setSeasonTab('s1');
              }}
              className={`w-full px-2 sm:px-4 py-2.5 rounded-xl text-[10.5px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wide transition cursor-pointer flex items-center justify-center whitespace-nowrap ${
                seasonTab === 's1'
                  ? 'bg-gradient-to-r from-emerald-400 via-green-400 to-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.5)] border border-emerald-200'
                  : 'bg-slate-900/90 text-slate-300 border border-white/15 hover:bg-slate-800'
              }`}
            >
              SEASON 1 - LIVE 🟢
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setSeasonTab('s2');
              }}
              className={`w-full px-2 sm:px-4 py-2.5 rounded-xl text-[10.5px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wide transition cursor-pointer flex items-center justify-center whitespace-nowrap ${
                seasonTab === 's2'
                  ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 text-slate-950 shadow-[0_0_18px_rgba(250,204,21,0.55)] border border-yellow-100'
                  : 'bg-amber-950/50 text-amber-200 border border-amber-400/45 hover:bg-amber-900/50'
              }`}
            >
              UPCOMING SEASON 2 🔒
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            aria-label="Close Royal Pass"
            className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer active:scale-90 transition"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* TOAST NOTIFICATION */}
        {toastMsg && (
          <div className="shrink-0 px-3 py-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 text-center text-xs sm:text-sm font-black shadow-md">
            {toastMsg}
          </div>
        )}

        {/* ==================== TAB 2 VIEW: UPCOMING - SEASON 2 - GOLDEN KING (LIVE COUNTDOWN + 4 LOCKED CARDS, PREVIEW ONLY!) ==================== */}
        {seasonTab === 's2' ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-4 bg-gradient-to-b from-[#1E1404] via-[#120E08] to-[#080706]">
            {/* BIG LIVE COUNTDOWN BANNER (TICKS EVERY SECOND!) */}
            <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-600/20 border-2 border-yellow-400 shadow-[0_0_32px_rgba(250,204,21,0.28)] text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400 text-slate-950 font-black text-[10px] sm:text-xs uppercase tracking-widest mb-2 shadow">
                <Clock className="w-3.5 h-3.5 stroke-[2.8]" />
                <span>UPCOMING SEASON 2 · PREVIEW ONLY</span>
              </div>
              <h2
                id="royalpass-title"
                className="font-display font-black text-2xl sm:text-4xl uppercase tracking-wide bg-gradient-to-r from-yellow-100 via-yellow-300 to-amber-400 bg-clip-text text-transparent leading-tight"
              >
                👑 SEASON 2 - GOLDEN KING 🔒
              </h2>
              <div className="mt-3 inline-flex flex-col items-center justify-center gap-1 px-4 sm:px-6 py-2.5 rounded-2xl bg-slate-950/90 border border-yellow-400/70 shadow-inner">
                <span className="font-mono font-black text-base sm:text-2xl text-yellow-300 tabular-nums tracking-wider">
                  {seasonCountdown.days} DAYS : {seasonCountdown.hours} HRS LEFT
                </span>
                <span className="font-mono font-bold text-[11px] sm:text-xs text-amber-200/80 tabular-nums tracking-widest">
                  {seasonCountdown.mins} MIN : {seasonCountdown.secs} SEC · 2-MONTH SEASON
                </span>
              </div>
              {s2LockNotice && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-950/90 border border-rose-400/70 text-rose-100 font-black text-xs">
                  <Lock className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                  <span>{s2LockNotice}</span>
                </div>
              )}
            </div>

            {/* 3 GOLDEN LOCKED CARDS (RP 25, RP 50, RP 75) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* RP 25: GOLDEN HELMET */}
              <button
                type="button"
                onClick={handleLockedS2CardClick}
                className="relative text-left p-4 rounded-2xl bg-gradient-to-b from-amber-500/20 via-slate-950/90 to-black/95 border-2 border-yellow-400/80 shadow-[0_0_20px_rgba(250,204,21,0.2)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-yellow-400 text-slate-950 font-black text-[11px] uppercase">
                    RP 25
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 border border-yellow-400/60 text-yellow-300 font-black text-[10px]">
                    <Lock className="w-3 h-3" /> LOCK
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-amber-950/80 border-2 border-yellow-300/80 flex items-center justify-center shrink-0">
                    <Season2GoldenArtwork kind="helmet" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-black text-lg text-yellow-200 uppercase leading-tight">
                      GOLDEN HELMET
                    </div>
                    <div className="text-[11px] text-amber-100/85 mt-0.5">
                      Full Golden Visor + "KING" Back
                    </div>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-yellow-400/35 text-center text-[11px] font-black text-amber-300">
                  🔒 Unlocks in Season 2
                </div>
              </button>

              {/* RP 50: GOLDEN NAME PLATE */}
              <button
                type="button"
                onClick={handleLockedS2CardClick}
                className="relative text-left p-4 rounded-2xl bg-gradient-to-b from-amber-500/20 via-slate-950/90 to-black/95 border-2 border-yellow-400/80 shadow-[0_0_20px_rgba(250,204,21,0.2)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-yellow-400 text-slate-950 font-black text-[11px] uppercase">
                    RP 50
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 border border-yellow-400/60 text-yellow-300 font-black text-[10px]">
                    <Lock className="w-3 h-3" /> LOCK
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-amber-950/80 border-2 border-yellow-300/80 flex items-center justify-center shrink-0">
                    <Season2GoldenArtwork kind="plate" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-black text-lg text-yellow-200 uppercase leading-tight">
                      GOLDEN NAME PLATE
                    </div>
                    <div className="text-[11px] text-amber-100/85 mt-0.5">
                      24K Royal "KING-S2" Bike Plate
                    </div>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-yellow-400/35 text-center text-[11px] font-black text-amber-300">
                  🔒 Unlocks in Season 2
                </div>
              </button>

              {/* RP 75: GOLDEN BIKE */}
              <button
                type="button"
                onClick={handleLockedS2CardClick}
                className="relative text-left p-4 rounded-2xl bg-gradient-to-b from-amber-500/20 via-slate-950/90 to-black/95 border-2 border-yellow-400/80 shadow-[0_0_20px_rgba(250,204,21,0.2)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-yellow-400 text-slate-950 font-black text-[11px] uppercase">
                    RP 75
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 border border-yellow-400/60 text-yellow-300 font-black text-[10px]">
                    <Lock className="w-3 h-3" /> LOCK
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-amber-950/80 border-2 border-yellow-300/80 flex items-center justify-center shrink-0">
                    <Season2GoldenArtwork kind="bike" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-black text-lg text-yellow-200 uppercase leading-tight">
                      GOLDEN BIKE
                    </div>
                    <div className="text-[11px] text-amber-100/85 mt-0.5">
                      S2 Sovereign 24K Gold Superbike
                    </div>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-yellow-400/35 text-center text-[11px] font-black text-amber-300">
                  🔒 Unlocks in Season 2
                </div>
              </button>
            </div>

            {/* RP 100: MYTHIC GOLDEN SUIT — SAB SE BARA HERO CARD WITH GOLDEN GLOW (LOCKED PREVIEW ONLY) */}
            <button
              type="button"
              onClick={handleLockedS2CardClick}
              className="relative w-full text-left p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#3A2404] via-[#261905] to-[#3A2404] border-2 border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.42)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer overflow-hidden"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-yellow-400/20 blur-2xl" />
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 relative z-10">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-b from-amber-500/30 to-black/95 border-2 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.5)] flex items-center justify-center shrink-0">
                  <Season2GoldenArtwork kind="suit" large />
                </div>
                <div className="flex-1 text-center sm:text-left min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
                    <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 text-slate-950 font-black text-xs uppercase shadow">
                      RP 100 · GRAND MYTHIC FINALE
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-yellow-300/70 text-yellow-300 font-black text-xs">
                      <Lock className="w-3.5 h-3.5" /> LOCKED
                    </span>
                  </div>
                  <h3 className="font-display font-black text-2xl sm:text-4xl uppercase tracking-wide bg-gradient-to-r from-yellow-100 via-yellow-300 to-amber-400 bg-clip-text text-transparent leading-none">
                    👑 MYTHIC GOLDEN SUIT
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-100/90 mt-1.5 leading-relaxed">
                    Season 2&apos;s rarest Mythic Golden King Suit! Pure 24K royal gold armor &amp; glowing crown aura.
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-950/85 border border-yellow-400/55 text-yellow-300 font-black text-xs">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Currently Locked - Unlocks when Season 1 ends</span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        ) : (
          <>
            {/* ==================== TAB 1 VIEW: SEASON 1 - LIVE (100 RP, CLAIMABLE, PREMIUM ACTIVE) ==================== */}
            <header className="shrink-0 px-3 sm:px-5 pt-2.5 pb-2.5 bg-gradient-to-r from-[#1A1205] via-[#130F09] to-[#1A1205] border-b border-amber-500/35">
              {/* Row A: Title + Days Left + RP Points */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
                      <Crown className="w-3 h-3 fill-slate-950" />
                      ROYAL PASS S1
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-950/90 border border-red-500/50 text-red-200 text-[10px] font-black uppercase tabular-nums">
                      <Clock className="w-3 h-3 shrink-0" />
                      {seasonCountdown.days}D : {seasonCountdown.hours}H : {seasonCountdown.mins}M : {seasonCountdown.secs}S · 2 MONTHS
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-black tabular-nums">
                      RP Points: {battlePass.xp.toLocaleString()}
                    </span>
                  </div>
                  <h2
                    id="royalpass-title"
                    className="font-display font-black text-lg sm:text-2xl uppercase tracking-tight bg-gradient-to-r from-yellow-200 via-amber-400 to-yellow-200 bg-clip-text text-transparent leading-tight mt-1 truncate"
                  >
                    👑 SEASON 1 - KING OF KARACHI
                  </h2>
                </div>
              </div>

              {/* Row B: LEVEL X/100 + XP Bar */}
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs font-black mb-1">
                  <span className="text-amber-300 tracking-wide">
                    LEVEL {bpInfo.level}/{MAX_BP_LEVEL}
                  </span>
                  <span className="text-slate-200 tabular-nums">
                    {bpInfo.isMax
                      ? 'MAX RP 100 REACHED! 👑'
                      : `XP Bar: ${bpInfo.xpInLevel}/${bpInfo.xpForNext} XP`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-900 border border-amber-500/40 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.7)] transition-[width] duration-500"
                    style={{ width: `${bpInfo.pct}%` }}
                  />
                </div>
              </div>

              {/* Row C: Action Buttons (Premium Unlock Coins/Diamonds + Early Mythic Suit + Claim All) */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {!battlePass.isPremium ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setUnlockModalOpen(true);
                      }}
                      className="flex-1 min-w-[200px] py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm tracking-wide border border-yellow-100 shadow-[0_0_20px_rgba(250,204,21,0.45)] active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Crown className="w-4 h-4 fill-slate-950 shrink-0" />
                      <span>
                        👑 PREMIUM UNLOCK - {PREMIUM_PASS_DIAMOND_COST} 💎 DIAMONDS
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClaimAll}
                      className={`py-2 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wide border transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                        claimableRewardsCount > 0
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                          : 'bg-slate-800/90 text-slate-300 border-white/15 hover:bg-slate-700'
                      }`}
                    >
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>
                        🎁 CLAIM ALL{claimableRewardsCount > 0 ? ` (${claimableRewardsCount})` : ''}
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <div
                      className={`flex-1 min-w-[210px] py-2 px-3 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 ${
                        battlePass.isDiamondPremium
                          ? 'bg-gradient-to-r from-sky-500/30 via-cyan-400/25 to-indigo-500/30 border border-cyan-300/80 text-cyan-100 shadow-[0_0_18px_rgba(56,189,248,0.3)]'
                          : 'bg-gradient-to-r from-amber-500/25 via-yellow-400/25 to-amber-500/25 border border-yellow-300/70 text-yellow-200 shadow-[0_0_18px_rgba(250,204,21,0.22)]'
                      }`}
                    >
                      {battlePass.isDiamondPremium ? (
                        <Gem className="w-4 h-4 text-cyan-300 shrink-0" />
                      ) : (
                        <Crown className="w-4 h-4 text-yellow-300 fill-yellow-300 shrink-0" />
                      )}
                      <span className="truncate">
                        {battlePass.isDiamondPremium
                          ? '💎 DIAMOND PREMIUM ACTIVE - All 100 Premium Rewards Unlocked!'
                          : '👑 PREMIUM PASS ACTIVE - All 100 Premium Rewards Unlocked!'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClaimAll}
                      className={`py-2 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wide border transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                        claimableRewardsCount > 0
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                          : 'bg-slate-800/90 text-slate-300 border-white/15 hover:bg-slate-700'
                      }`}
                    >
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>
                        🎁 CLAIM ALL{claimableRewardsCount > 0 ? ` (${claimableRewardsCount})` : ''}
                      </span>
                    </button>
                  </>
                )}

                {/* Early Unlock RP 100 Mythic Suit with 500 Rare Diamonds */}
                {onEarlyUnlockMythicSuit && !battlePass.mythicSuitEarlyUnlocked && (
                  <button
                    type="button"
                    onClick={handleEarlyUnlockMythic}
                    className="py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 hover:brightness-110 text-white font-black text-[11px] sm:text-xs tracking-wide border border-cyan-300/70 shadow cursor-pointer flex items-center gap-1.5 active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <Gem className="w-3.5 h-3.5 text-cyan-200 shrink-0" />
                    <span>MYTHIC SUIT RP100 · {MYTHIC_SUIT_EARLY_DIAMOND_COST} 💎</span>
                  </button>
                )}
              </div>

              {/* Diamond Balance + Rewarded Video Ad Button (Ad #2 — shared Rewarded Ad Unit) */}
              {onWatchVideoForDiamond && (
                <div className="mt-2.5 p-2.5 rounded-2xl bg-slate-950/80 border border-cyan-400/45 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-cyan-300">
                      Your Diamond Balance
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 border border-cyan-200 font-black text-xs text-white tabular-nums">
                      <Gem className="w-3.5 h-3.5 text-cyan-200" />
                      {walletDiamonds}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onWatchVideoForDiamond();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider border border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.4)] active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Gem className="w-4 h-4 shrink-0" />
                    <span>WATCH VIDEO - GET 1 DIAMOND</span>
                  </button>
                </div>
              )}
            </header>

            {/* ==================== 2. S1 SUB-TABS BAR (REWARDS 1-100 | RP MISSIONS) + MILESTONE JUMPS ==================== */}
            <div className="shrink-0 px-3 sm:px-5 py-2 bg-black/60 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setActiveTab('rewards');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wide uppercase transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'rewards'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                      : 'bg-slate-900 text-slate-300 border border-white/10 hover:bg-slate-800'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>100 RP REWARDS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setActiveTab('missions');
                  }}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wide uppercase transition cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'missions'
                      ? 'bg-gradient-to-r from-emerald-400 to-green-500 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                      : 'bg-slate-900 text-slate-300 border border-white/10 hover:bg-slate-800'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>RP MISSIONS</span>
                  {claimableMissionsCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-black">
                      {claimableMissionsCount}
                    </span>
                  )}
                </button>
              </div>

          {/* Quick Jump Pills for 25 / 50 / 75 / 100 Mega Rewards */}
          {activeTab === 'rewards' && (
            <div className="flex items-center gap-1 overflow-x-auto">
              {[
                { label: `RP ${bpInfo.level}`, lv: bpInfo.level, mega: false },
                { label: 'RP 25 🏍️', lv: 25, mega: true },
                { label: 'RP 50 🔥', lv: 50, mega: true },
                { label: 'RP 75 🐉', lv: 75, mega: true },
                { label: 'RP 100 👑', lv: 100, mega: true },
              ].map((j) => (
                <button
                  key={j.label}
                  type="button"
                  onClick={() => scrollToLevel(j.lv)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-black whitespace-nowrap cursor-pointer transition ${
                    j.mega
                      ? 'bg-amber-500/20 hover:bg-amber-400/35 border border-amber-400/50 text-amber-200'
                      : 'bg-white/10 hover:bg-white/20 border border-white/15 text-white'
                  }`}
                >
                  {j.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ==================== 3. MAIN BODY: ZERO-OVERLAP 2-ROW TRACK OR RP MISSIONS ==================== */}
        {activeTab === 'rewards' ? (
          <div className="flex-1 min-h-0 flex flex-col px-2.5 sm:px-4 py-2 overflow-hidden">
            {/* Explicit Row Legend Strip (Zero Overlap!) */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1 mb-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-[10px] sm:text-[11px] font-black uppercase tracking-wide">
                <span>ROW 1: FREE PASS - Coins, Skins &amp; Items</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-950/80 border border-amber-400/70 text-amber-300 text-[10px] sm:text-[11px] font-black uppercase tracking-wide">
                <Crown className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>ROW 2: PREMIUM PASS - {SEASON_TOTAL_DIAMONDS} 💎 + 36,100 Coins + 18 Rare Items</span>
              </div>
            </div>

            {/* Horizontally Scrollable 100-Column Track: Each Level has ROW 1 (Free) on top & ROW 2 (Premium) cleanly below */}
            <div
              className="flex-1 min-h-0 overflow-x-auto overflow-y-auto pb-2 scroll-smooth"
              style={{ scrollbarWidth: 'thin' }}
            >
              <div className="inline-flex items-stretch gap-3 min-h-full pr-4">
                {SEASON_1_LEVELS.map((spec: BpLevelSpec) => {
                  const isReached = spec.level <= bpInfo.level;
                  const isCurrent = spec.level === bpInfo.level;
                  const isMega = Boolean(spec.isMegaMilestone);
                  const isLevel100 = spec.level === 100;

                  const freeClaimed = battlePass.claimedFreeLevels.includes(spec.level);
                  const premClaimed = battlePass.claimedPremiumLevels.includes(spec.level);
                  const canClaimFree = isReached && !freeClaimed;
                  const canClaimPrem = isReached && battlePass.isPremium && !premClaimed;

                  return (
                    <div
                      key={spec.level}
                      ref={(el) => {
                        levelColRefs.current[spec.level] = el;
                      }}
                      className={`shrink-0 flex flex-col gap-2.5 ${
                        isMega ? 'w-[228px] sm:w-[244px]' : 'w-[142px] sm:w-[152px]'
                      }`}
                    >
                      {/* LEVEL COLUMN HEADER */}
                      <div
                        className={`h-7 px-2.5 rounded-lg flex items-center justify-between border ${
                          isLevel100
                            ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-yellow-100 shadow-[0_0_16px_rgba(250,204,21,0.65)]'
                            : isMega
                              ? 'bg-gradient-to-r from-amber-500/35 to-yellow-500/25 text-yellow-200 border-amber-400'
                              : isCurrent
                                ? 'bg-amber-500/20 text-amber-300 border-amber-400/80'
                                : isReached
                                  ? 'bg-emerald-950/75 text-emerald-300 border-emerald-500/50'
                                  : 'bg-slate-900/90 text-slate-400 border-white/10'
                        }`}
                      >
                        <span className="text-xs font-black tracking-wide flex items-center gap-1">
                          {isMega && <Crown className="w-3.5 h-3.5" />}
                          RP {spec.level}
                        </span>
                        {isMega ? (
                          <span
                            className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded ${
                              isLevel100
                                ? 'bg-slate-950 text-yellow-300'
                                : 'bg-amber-400 text-slate-950'
                            }`}
                          >
                            MEGA REWARD
                          </span>
                        ) : isReached ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-emerald-300">
                            <Check className="w-3 h-3 stroke-[3]" />
                            {isCurrent ? 'NOW' : 'OK'}
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold opacity-75 tabular-nums">
                            {(spec.level - 1) * 100} XP
                          </span>
                        )}
                      </div>

                      {/* ==================== ROW 1 CARD: FREE PASS (GREEN BORDER) ==================== */}
                      <div
                        className={`h-[154px] rounded-2xl p-2.5 border-2 flex flex-col items-center justify-between text-center transition-all ${
                          canClaimFree
                            ? 'bg-gradient-to-b from-emerald-950/90 to-slate-950 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.35)]'
                            : freeClaimed
                              ? 'bg-slate-950/85 border-emerald-700/50 opacity-85'
                              : 'bg-[#0F141A] border-emerald-600/55'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between">
                          <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400">
                            FREE PASS
                          </span>
                          {freeClaimed && <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />}
                        </div>

                        {spec.free.bikeId ? (
                          <MegaBikeIllustration bikeId={spec.free.bikeId} />
                        ) : (
                          <CompactRewardIcon reward={spec.free} isPremium={false} />
                        )}

                        <div className="w-full min-w-0">
                          <div className="text-[11px] sm:text-xs font-black text-white leading-tight truncate">
                            {spec.free.title}
                          </div>
                          {!freeClaimed && isRewardDuplicateOwned(spec.free) ? (
                            <div className="text-[9px] font-black text-amber-300 leading-tight truncate mt-0.5">
                              OWNED → +{getDuplicateReplacementCoins(spec.free)} 🪙
                            </div>
                          ) : (
                            <div className="text-[9.5px] font-semibold text-slate-400 leading-tight truncate mt-0.5">
                              {spec.free.subtitle}
                            </div>
                          )}
                        </div>

                        {freeClaimed ? (
                          <span className="w-full py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black uppercase">
                            CLAIMED ✓
                          </span>
                        ) : canClaimFree ? (
                          <button
                            type="button"
                            onClick={() => handleClaimSingle(spec.level, 'free')}
                            className="w-full py-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-green-500 hover:brightness-110 text-slate-950 text-[10px] font-black uppercase tracking-wide shadow cursor-pointer active:scale-95 transition"
                          >
                            CLAIM FREE
                          </button>
                        ) : (
                          <span className="w-full py-1 rounded-lg bg-slate-900 border border-white/10 text-slate-500 text-[10px] font-bold">
                            LOCKED · RP {spec.level}
                          </span>
                        )}
                      </div>

                      {/* ==================== ROW 2 CARD: PREMIUM PASS (GOLDEN BORDER + CROWN) ==================== */}
                      <div
                        onClick={() => {
                          if (!battlePass.isPremium) {
                            sound.playTap();
                            setUnlockModalOpen(true);
                          }
                        }}
                        className={`relative h-[220px] rounded-2xl p-2.5 border-2 flex flex-col items-center justify-between text-center transition-all ${
                          isLevel100
                            ? 'bg-gradient-to-b from-amber-900/55 via-[#1C1206] to-black border-yellow-300 shadow-[0_0_28px_rgba(250,204,21,0.5)]'
                            : isMega
                              ? 'bg-gradient-to-b from-amber-950/75 via-[#171109] to-black border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                              : canClaimPrem
                                ? 'bg-gradient-to-b from-amber-950/60 to-slate-950 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                                : 'bg-gradient-to-b from-[#17130A] to-[#0A0A0E] border-amber-500/55'
                        } ${!battlePass.isPremium ? 'cursor-pointer hover:border-yellow-300' : ''}`}
                      >
                        {/* Top Row: Crown + PREMIUM + Lock */}
                        <div className="w-full flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-amber-300">
                            <Crown className="w-3 h-3 fill-amber-300 text-amber-300" />
                            PREMIUM
                          </span>
                          {spec.premium.isLimitedEdition ? (
                            <span className="px-1.5 py-0.2 rounded bg-red-600 text-yellow-100 text-[8px] font-black uppercase tracking-wide">
                              LIMITED EDITION
                            </span>
                          ) : !battlePass.isPremium ? (
                            <Lock className="w-3.5 h-3.5 text-amber-400" />
                          ) : premClaimed ? (
                            <Check className="w-3.5 h-3.5 text-amber-300 stroke-[3]" />
                          ) : null}
                        </div>

                        {/* Center Visual: Huge Bike Graphic on Mega Milestones OR Crisp Icon */}
                        {spec.premium.bikeId ? (
                          <MegaBikeIllustration bikeId={spec.premium.bikeId} large={isMega} />
                        ) : (
                          <CompactRewardIcon reward={spec.premium} isPremium />
                        )}

                        {/* Title + Bonus Summary (or Owned Duplicate -> 2/3/4 Diamonds badge) */}
                        <div className="w-full min-w-0">
                          <div
                            className={`font-black leading-tight ${
                              isMega
                                ? 'text-xs sm:text-[13px] text-yellow-200'
                                : 'text-[11px] sm:text-xs text-amber-100 truncate'
                            }`}
                          >
                            {spec.premium.title}
                          </div>
                          {!premClaimed && isRewardDuplicateOwned(spec.premium) && (
                            <div className="mt-0.5 inline-block px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-300/60 text-amber-200 text-[8.5px] font-black">
                              DUPLICATE → +{getDuplicateReplacementCoins(spec.premium)} 🪙
                            </div>
                          )}
                          {spec.premium.bonusSummary ? (
                            <div className="mt-1 space-y-0.5 text-[9px] font-bold text-amber-200/90 leading-tight">
                              {spec.premium.bonusSummary.slice(0, 3).map((line) => (
                                <div key={line} className="truncate">
                                  {line}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[9.5px] font-semibold text-slate-400 leading-tight line-clamp-2 mt-0.5">
                              {spec.premium.subtitle}
                            </div>
                          )}
                        </div>

                        {/* Bottom Action / Lock State */}
                        {premClaimed ? (
                          <span className="w-full py-1.5 rounded-lg bg-amber-400/20 border border-amber-300/50 text-amber-200 text-[10px] font-black uppercase">
                            CLAIMED ✓
                          </span>
                        ) : !battlePass.isPremium ? (
                          <div className="w-full py-1.5 px-2 rounded-lg bg-black/80 border border-amber-400/60 text-amber-300 text-[9.5px] font-black uppercase flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>PREMIUM REQUIRED</span>
                          </div>
                        ) : canClaimPrem ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClaimSingle(spec.level, 'premium');
                            }}
                            className="w-full py-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 text-[10px] font-black uppercase tracking-wide shadow-[0_0_12px_rgba(250,204,21,0.65)] cursor-pointer active:scale-95 transition"
                          >
                            CLAIM PREMIUM
                          </button>
                        ) : (
                          <span className="w-full py-1.5 rounded-lg bg-slate-950/90 border border-white/10 text-slate-500 text-[10px] font-bold">
                            LOCKED · RP {spec.level}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ==================== RP MISSIONS TAB (DAILY / WEEKLY / SEASON) ==================== */
          <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3 space-y-4">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 text-[11px] font-bold text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <span>⚡ XP Formula: 100 Score = 10 XP · 1 Mission = 50 XP · Daily Login = 100 XP</span>
              <span className="text-yellow-300 font-black">100 XP = 1 RP LEVEL</span>
            </div>

            {[
              { title: 'DAILY RP MISSIONS', badge: 'DAILY RESET', list: dailyMissions, accent: 'text-emerald-400 border-emerald-500/40' },
              { title: 'WEEKLY RP MISSIONS', badge: 'WEEKLY', list: weeklyMissions, accent: 'text-sky-400 border-sky-500/40' },
              { title: 'SEASON 1 RP MISSIONS', badge: 'BIG XP', list: seasonMissions, accent: 'text-amber-300 border-amber-400/50' },
            ].map((group) => (
              <div key={group.title} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className={`text-xs sm:text-sm font-black uppercase tracking-wider ${group.accent.split(' ')[0]}`}>
                    {group.title}
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400">{group.badge}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {group.list.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl bg-slate-950/90 border flex items-center justify-between gap-3 ${
                        m.canClaim
                          ? 'border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                          : 'border-white/12'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-black text-white truncate">
                            {m.title}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black shrink-0">
                            +{m.xpReward} XP
                          </span>
                        </div>
                        <div className="mt-1.5 w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              m.completed ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${m.pct}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[10px] font-bold text-slate-400 tabular-nums">
                          {m.current.toLocaleString()} / {m.target.toLocaleString()} {m.unit}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {m.claimed ? (
                          <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-emerald-400 border border-emerald-500/40 text-[11px] font-black inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> DONE
                          </span>
                        ) : m.canClaim ? (
                          <button
                            type="button"
                            onClick={() => handleClaimMission(m)}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wide shadow-[0_0_14px_rgba(16,185,129,0.55)] active:scale-95 transition cursor-pointer"
                          >
                            CLAIM XP
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-slate-500 text-[10px] font-black">
                            {m.pct}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
          </>
        )}

        {/* ==================== 4. DUAL PREMIUM UNLOCK POPUP (COINS OR RARE DIAMONDS) ==================== */}
        {unlockModalOpen && !battlePass.isPremium && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm"
            onClick={() => {
              setUnlockModalOpen(false);
              setLowFundsMsg(null);
            }}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#1F1507] via-[#120F16] to-[#08080C] border-2 border-amber-400 shadow-[0_0_45px_rgba(250,204,21,0.45)] p-4 sm:p-5 text-white max-h-[90dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-6 h-6 text-yellow-300 fill-yellow-300" />
                  <h3 className="font-display font-black text-xl sm:text-2xl uppercase text-yellow-300">
                    PREMIUM PASS UNLOCK
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockModalOpen(false);
                    setLowFundsMsg(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Hero Preview: VALKYRIE RP 100 Limited Edition */}
              <div className="mb-3">
                <MegaBikeIllustration bikeId="valkyrie" large />
                <p className="text-center text-[11px] font-black text-amber-200 mt-1.5">
                  RP 25 CX 750F · RP 50 ZX 700 · RP 75 GSX 1300 · RP 100 VALKYRIE GOLDEN KING!
                </p>
              </div>

              {lowFundsMsg !== null && (
                <div className="mb-3 p-2.5 rounded-xl bg-red-950/90 border border-red-500/70 text-center text-xs font-black text-red-100">
                  {lowFundsMsg}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setUnlockModalOpen(false);
                      onClose();
                      onOpenFreeCoins();
                    }}
                    className="block mx-auto mt-1.5 px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black cursor-pointer"
                  >
                    GET FREE COINS &amp; DIAMONDS →
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                {/* PACK 1: ROYAL PASS PREMIUM — STRICTLY 300 DIAMONDS ONLY (NO COINS!) */}
                <div className="p-3.5 rounded-2xl bg-slate-950/85 border-2 border-cyan-400/75 shadow-[0_0_20px_rgba(56,189,248,0.2)]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-black text-sm uppercase text-yellow-300 flex items-center gap-1.5">
                      <Crown className="w-4 h-4 fill-yellow-300" />
                      ROYAL PASS PREMIUM
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/60 text-cyan-200">
                      DIAMONDS ONLY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mb-2.5">
                    Unlock all 100 Premium Rewards (300 💎 + 36,100 Coins + 18 Rare Items · 2-Month Season) for just <strong className="text-cyan-300">{PREMIUM_PASS_DIAMOND_COST} Rare Diamonds</strong>!
                  </p>
                  <button
                    type="button"
                    onClick={() => handlePurchasePremium(false)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs sm:text-sm border border-cyan-200/80 shadow-[0_0_16px_rgba(56,189,248,0.4)] cursor-pointer active:scale-[0.98] transition"
                  >
                    💎 UNLOCK PREMIUM — {PREMIUM_PASS_DIAMOND_COST} DIAMONDS
                  </button>
                </div>

                {/* PACK 2: PREMIUM + 25 LEVELS — DIAMONDS ONLY */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/60 to-slate-950/90 border-2 border-yellow-300/80">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-black text-sm uppercase text-amber-300 flex items-center gap-1.5">
                      <Zap className="w-4 h-4 fill-amber-300" />
                      PREMIUM + 25 LEVELS
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                      BEST VALUE
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-100/85 mb-2.5">
                    Premium + Instant Jump to RP 25! Unlock Golden Helmet + CX 750F + Coins right away!
                  </p>
                  <button
                    type="button"
                    onClick={() => handlePurchasePremium(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs sm:text-sm border border-cyan-200/80 cursor-pointer active:scale-[0.98] transition"
                  >
                    💎 PREMIUM + 25 LEVELS — {PREMIUM_PLUS_25_DIAMOND_COST} DIAMONDS
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
