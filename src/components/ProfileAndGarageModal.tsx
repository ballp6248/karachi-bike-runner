import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bike,
  Check,
  Cloud,
  CloudOff,
  Coins,
  Copy,
  Crown,
  Edit3,
  Eye,
  Gem,
  Lock,
  Palette,
  RotateCcw,
  Shield,
  Shirt,
  Sparkles,
  Star,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { BIKES, BikeId, GarageBikeId, getBikeConfig, normalizeBikeId } from '../game/config';
import { BIKE_SKINS, BikeSkinId, ShopState } from '../game/shop';
import {
  BattlePassState,
  BpCosmeticsLoadout,
  BpHelmetId,
  BpJacketId,
  BpTrailId,
  CharacterSkinId,
  getBpLevelInfo,
} from '../game/battlePass';
import {
  COLLECTION_CHARACTER_SKINS,
  COLLECTION_HELMETS,
  COLLECTION_JACKETS,
  COLLECTION_TRAILS,
} from '../game/collection';
import { COUNTRY_FLAGS, PlayerProfileState } from '../game/cloudSave';
import {
  PROFILE_AVATAR_PRESETS,
  RACE_LOSS_XP,
  RACE_WIN_XP,
  getLevelBarProgress,
} from '../game/playerLevel';
import {
  PROFILE_FRAMES,
  ProfileFrameId,
  RankState,
  WEEKLY_KING_FRAME_SPEC,
  getRankProgress,
} from '../game/rank';
import {
  AchievementProgressItem,
  AchievementsState,
  ACHIEVEMENTS,
  EquippedTitleId,
} from '../game/achievements';
import { drawRearBikeAndRider } from '../game/drawKarachi';
import { RankBadge } from './RankBadge';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { TitleBadge } from './TitleBadge';
import { AchievementsListView } from './AchievementsListView';
import {
  BikeCustomConfig,
  BikeCustomCurrency,
  BikeCustomState,
  getBikeCustomForBike,
} from '../game/bikeCustom';
import { sound } from '../game/sound';
import { generateCandidateInviteCode } from '../game/friends';
import { BikeCustomModal } from './BikeCustomModal';

interface ProfileAndGarageModalProps {
  initialTab?: 'profile' | 'achievements' | 'garage';
  profile: PlayerProfileState;
  playerUidCode?: string;
  playerLevel?: number;
  cloudSyncStatus: 'synced' | 'syncing' | 'offline' | 'guest';
  highScore: number;
  maxCompletedLevel: number;
  walletCoins: number;
  diamonds: number;
  ownedBikes: BikeId[];
  selectedBike: BikeId;
  shop: ShopState;
  rank: RankState;
  battlePass: BattlePassState;
  achievements: AchievementsState;
  bikeCustomState: BikeCustomState;
  onBuyBikeCustomOption: (optionKey: string, price: number, currency: BikeCustomCurrency) => boolean;
  onSaveBikeCustom: (bikeId: BikeId, config: BikeCustomConfig) => void;
  onUpdateProfile: (name: string, flag: string, photoUrl?: string) => void;
  onSelectBike: (bikeId: BikeId) => void;
  onBuyBike: (bikeId: BikeId, price: number) => boolean;
  onEquipSkin: (skinId: BikeSkinId) => void;
  onBuySkin: (skinId: BikeSkinId, price: number) => boolean;
  onEquipHelmet: (helmetId: BpHelmetId) => void;
  onBuyHelmet: (helmetId: BpHelmetId) => boolean;
  onEquipJacket: (jacketId: BpJacketId) => void;
  onBuyJacket: (jacketId: BpJacketId) => boolean;
  onEquipCharacterSkin: (skinId: CharacterSkinId) => void;
  onBuyCharacterSkin: (skinId: CharacterSkinId) => boolean;
  onEquipTrail: (trailId: BpTrailId) => void;
  onBuyTrail: (trailId: BpTrailId) => boolean;
  onEquipProfileFrame: (frameId: ProfileFrameId) => void;
  onApplyTitle: (titleId: EquippedTitleId | null) => void;
  onClaimAchievement: (item: AchievementProgressItem) => void;
  onTriggerConfetti?: () => void;
  onOpenLogin: () => void;
  onClose: () => void;
}

type CollectionSubTab = 'bikes' | 'skins' | 'helmets' | 'jackets' | 'characters' | 'trails';

/**
 * Live 60FPS In-Race Rear Preview Canvas inside My Collection / Garage.
 * Shows the exact Bike + Bike Skin + Helmet + Jacket + Character Skin + Trail
 * as it will appear in the actual Karachi Race!
 */
const LiveCollectionPreviewCanvas: React.FC<{
  bikeId: BikeId;
  skinId: BikeSkinId;
  cosmetics: BpCosmeticsLoadout;
  riderName: string;
  bikeCustom?: BikeCustomConfig;
}> = ({ bikeId, skinId, cosmetics, riderName, bikeCustom }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewStateRef = useRef({ bikeId, skinId, cosmetics, riderName, bikeCustom });
  previewStateRef.current = { bikeId, skinId, cosmetics, riderName, bikeCustom };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 360;
      const cssH = canvas.clientHeight || 168;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      // Sleek Night Karachi Showroom Backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, cssH);
      bg.addColorStop(0, '#050816');
      bg.addColorStop(0.55, '#0F172A');
      bg.addColorStop(1, '#090D16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle golden horizon glow
      const glow = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.72,
        10,
        cssW * 0.5,
        cssH * 0.72,
        cssW * 0.48
      );
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
      glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
      glow.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, cssW, cssH);

      // Moving road speed lines under preview stage
      const roadTop = cssH * 0.62;
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(cssW * 0.26, roadTop);
      ctx.lineTo(cssW * 0.74, roadTop);
      ctx.lineTo(cssW, cssH);
      ctx.lineTo(0, cssH);
      ctx.closePath();
      ctx.fill();

      // Golden turntable ring
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.86, 72, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Animated dashed lane markings
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.lineWidth = 2;
      const dashOffset = (t * 60) % 24;
      for (let y = roadTop + dashOffset * 0.4; y < cssH; y += 22) {
        const ratio = (y - roadTop) / (cssH - roadTop);
        const spread = 24 + ratio * 70;
        ctx.beginPath();
        ctx.moveTo(cssW * 0.5 - spread, y);
        ctx.lineTo(cssW * 0.5 - spread - 3, y + 7);
        ctx.moveTo(cssW * 0.5 + spread, y);
        ctx.lineTo(cssW * 0.5 + spread + 3, y + 7);
        ctx.stroke();
      }

      const cur = previewStateRef.current;
      const lean = Math.sin(t * 1.4) * 0.055;
      drawRearBikeAndRider(
        ctx,
        cssW * 0.5,
        cssH * 0.85,
        Math.min(0.95, cssH / 182),
        {
          jumpHeight: 0,
          leanAngle: lean,
          duckAmount: 0,
          wheelSpin: t * 3.2,
          engineTime: t,
          pitchLift: 0,
        },
        cur.bikeId,
        true,
        cur.skinId,
        cur.cosmetics,
        cur.riderName,
        undefined,
        undefined,
        cur.bikeCustom
      );

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[162px] sm:h-[176px] block rounded-2xl border border-amber-400/35"
    />
  );
};

export const ProfileAndGarageModal: React.FC<ProfileAndGarageModalProps> = ({
  initialTab = 'profile',
  profile,
  playerUidCode,
  playerLevel,
  cloudSyncStatus,
  highScore,
  walletCoins,
  diamonds,
  ownedBikes,
  selectedBike,
  shop,
  rank,
  battlePass,
  achievements,
  bikeCustomState,
  onBuyBikeCustomOption,
  onSaveBikeCustom,
  onUpdateProfile,
  onSelectBike,
  onBuyBike,
  onEquipSkin,
  onBuySkin,
  onEquipHelmet,
  onBuyHelmet,
  onEquipJacket,
  onBuyJacket,
  onEquipCharacterSkin,
  onBuyCharacterSkin,
  onEquipTrail,
  onBuyTrail,
  onEquipProfileFrame,
  onApplyTitle,
  onClaimAchievement,
  onTriggerConfetti,
  onOpenLogin,
  onClose,
}) => {
  const [mainTab, setMainTab] = useState<'profile' | 'achievements' | 'garage'>(initialTab);
  const [garageSubTab, setGarageSubTab] = useState<CollectionSubTab>('bikes');
  const [customModalBikeId, setCustomModalBikeId] = useState<BikeId | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [flagInput, setFlagInput] = useState(profile.flag);
  const [photoInput, setPhotoInput] = useState(profile.photoUrl);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [uidCopied, setUidCopied] = useState(false);

  const displayUid = useMemo(
    () =>
      (playerUidCode && playerUidCode.trim()) ||
      generateCandidateInviteCode(profile.name, profile.uid || profile.name || 'GUEST', 0),
    [playerUidCode, profile.name, profile.uid]
  );

  const handleCopyUid = () => {
    sound.playTap();
    const markCopied = () => {
      setUidCopied(true);
      window.setTimeout(() => setUidCopied(false), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(displayUid)
        .then(markCopied)
        .catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = displayUid;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            markCopied();
          } catch {
            // Ignore clipboard errors
          }
        });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = displayUid;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markCopied();
      } catch {
        // Ignore clipboard errors
      }
    }
  };

  const effectiveLevel = playerLevel ?? profile.playerLevel ?? 1;
  const levelBar = getLevelBarProgress(effectiveLevel, profile.playerXp ?? 0);

  const normalizedSelectedBike = normalizeBikeId(selectedBike);
  const equippedCharSkin: CharacterSkinId =
    battlePass.cosmetics.characterSkin ??
    (battlePass.cosmetics.dragonSkin ? 'dragon-rider' : 'default');

  // Interactive Live Preview state (defaults to active equipped loadout; tapping any item previews it live!)
  const [previewBike, setPreviewBike] = useState<GarageBikeId>(normalizedSelectedBike);
  const [previewSkin, setPreviewSkin] = useState<BikeSkinId>(shop.equippedSkin);
  const [previewHelmet, setPreviewHelmet] = useState<BpHelmetId>(battlePass.cosmetics.helmet);
  const [previewJacket, setPreviewJacket] = useState<BpJacketId>(battlePass.cosmetics.jacket);
  const [previewCharSkin, setPreviewCharSkin] = useState<CharacterSkinId>(equippedCharSkin);
  const [previewTrail, setPreviewTrail] = useState<BpTrailId>(battlePass.cosmetics.trail);

  // Keep preview synced whenever the player equips an item
  useEffect(() => {
    setPreviewBike(normalizedSelectedBike);
  }, [normalizedSelectedBike]);
  useEffect(() => {
    setPreviewSkin(shop.equippedSkin);
  }, [shop.equippedSkin]);
  useEffect(() => {
    setPreviewHelmet(battlePass.cosmetics.helmet);
  }, [battlePass.cosmetics.helmet]);
  useEffect(() => {
    setPreviewJacket(battlePass.cosmetics.jacket);
  }, [battlePass.cosmetics.jacket]);
  useEffect(() => {
    setPreviewCharSkin(equippedCharSkin);
  }, [equippedCharSkin]);
  useEffect(() => {
    setPreviewTrail(battlePass.cosmetics.trail);
  }, [battlePass.cosmetics.trail]);

  const showFeedback = (text: string, ok = true) => {
    setFeedbackMsg({ text, ok });
    window.setTimeout(() => {
      setFeedbackMsg((cur) => (cur?.text === text ? null : cur));
    }, 2400);
  };

  const rankInfo = getRankProgress(rank.totalScore);
  const bpInfo = getBpLevelInfo(battlePass.xp);

  const ownedBikeSet = useMemo(() => {
    const s = new Set<GarageBikeId>(ownedBikes.map((id) => normalizeBikeId(id)));
    s.add('fzn-turbo');
    return s;
  }, [ownedBikes]);

  const ownedJacketSet = useMemo(() => {
    const s = new Set<BpJacketId>(['none', ...(battlePass.ownedJackets ?? [])]);
    if (battlePass.cosmetics.jacket) s.add(battlePass.cosmetics.jacket);
    return s;
  }, [battlePass.ownedJackets, battlePass.cosmetics.jacket]);

  const ownedCharSkinSet = useMemo(() => {
    const s = new Set<CharacterSkinId>(['default', ...(battlePass.ownedCharacterSkins ?? [])]);
    if (battlePass.cosmetics.dragonSkin) s.add('dragon-rider');
    if (battlePass.mythicSuitEarlyUnlocked) s.add('karachi-king-mythic');
    if (battlePass.cosmetics.characterSkin) s.add(battlePass.cosmetics.characterSkin);
    return s;
  }, [
    battlePass.ownedCharacterSkins,
    battlePass.cosmetics.dragonSkin,
    battlePass.cosmetics.characterSkin,
    battlePass.mythicSuitEarlyUnlocked,
  ]);

  const ownedHelmetSet = useMemo(() => {
    const s = new Set<BpHelmetId>(['black-gold-helmet', 'none', ...battlePass.ownedHelmets]);
    if (battlePass.cosmetics.helmet) s.add(battlePass.cosmetics.helmet);
    return s;
  }, [battlePass.ownedHelmets, battlePass.cosmetics.helmet]);

  const ownedTrailSet = useMemo(() => {
    const s = new Set<BpTrailId>(['none', ...battlePass.ownedTrails]);
    if (battlePass.cosmetics.trail) s.add(battlePass.cosmetics.trail);
    return s;
  }, [battlePass.ownedTrails, battlePass.cosmetics.trail]);

  // Sort Bikes: FZN TURBO + Owned Bikes first, then main hero bikes (AURA, VALKYRIE, GOLDEN AURA), then rest
  const orderedBikes = useMemo(() => {
    const featuredOrder: GarageBikeId[] = ['fzn-turbo', 'aura', 'valkyrie', 'golden-aura'];
    return [...BIKES].sort((a, b) => {
      const aOwned = ownedBikeSet.has(a.id) ? 0 : 1;
      const bOwned = ownedBikeSet.has(b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const aFeat = featuredOrder.indexOf(a.id);
      const bFeat = featuredOrder.indexOf(b.id);
      if (aFeat !== -1 && bFeat !== -1) return aFeat - bFeat;
      if (aFeat !== -1) return -1;
      if (bFeat !== -1) return 1;
      return a.coinPrice - b.coinPrice;
    });
  }, [ownedBikeSet]);

  const isPreviewingDifferent =
    previewBike !== normalizedSelectedBike ||
    previewSkin !== shop.equippedSkin ||
    previewHelmet !== battlePass.cosmetics.helmet ||
    previewJacket !== battlePass.cosmetics.jacket ||
    previewCharSkin !== equippedCharSkin ||
    previewTrail !== battlePass.cosmetics.trail;

  const resetPreviewToEquipped = () => {
    sound.playTap();
    setPreviewBike(normalizedSelectedBike);
    setPreviewSkin(shop.equippedSkin);
    setPreviewHelmet(battlePass.cosmetics.helmet);
    setPreviewJacket(battlePass.cosmetics.jacket);
    setPreviewCharSkin(equippedCharSkin);
    setPreviewTrail(battlePass.cosmetics.trail);
  };

  const previewCosmetics: BpCosmeticsLoadout = {
    ...battlePass.cosmetics,
    helmet: previewHelmet,
    jacket: previewJacket,
    characterSkin: previewCharSkin,
    dragonSkin: previewCharSkin === 'dragon-rider',
    trail: previewTrail,
  };

  const previewBikeCfg = getBikeConfig(previewBike);
  const previewSkinName =
    previewSkin === 'default'
      ? 'Original'
      : BIKE_SKINS.find((s) => s.id === previewSkin)?.name.replace(' Skin', '') ?? 'Custom';
  const previewHelmetName =
    COLLECTION_HELMETS.find((h) => h.id === previewHelmet)?.name ?? 'Helmet';
  const previewJacketName =
    COLLECTION_JACKETS.find((j) => j.id === previewJacket)?.name ?? 'Jacket';
  const previewCharName =
    COLLECTION_CHARACTER_SKINS.find((c) => c.id === previewCharSkin)?.name ?? 'Rider';

  const distanceDisplay =
    profile.totalDistance >= 1000
      ? `${(profile.totalDistance / 1000).toFixed(1)} km`
      : `${profile.totalDistance} m`;

  const handleOpenEditProfile = () => {
    sound.playTap();
    setNameInput(profile.name);
    setFlagInput(profile.flag);
    setPhotoInput(profile.photoUrl);
    setEditingProfile((v) => !v);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playTap();
    onUpdateProfile(
      nameInput.trim().slice(0, 40) || profile.name,
      flagInput,
      photoInput
    );
    setEditingProfile(false);
    showFeedback('Profile Updated & Saved!', true);
  };

  const myOwnedSkinsCount = BIKE_SKINS.filter((s) => shop.ownedSkins.includes(s.id)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/84 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-garage-title"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#131E35] to-[#090F1E] border-2 border-amber-400/75 shadow-[0_0_40px_rgba(15,23,42,0.9)] text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header + Main Switcher (PROFILE | MY COLLECTION) */}
        <div className="shrink-0 p-3.5 border-b border-white/15">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="min-w-0">
              <h2
                id="profile-garage-title"
                className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-amber-300 leading-none truncate"
              >
                {mainTab === 'profile'
                  ? 'RIDER PROFILE'
                  : mainTab === 'achievements'
                    ? 'ACHIEVEMENTS & TITLES'
                    : 'MY COLLECTION / GARAGE'}
              </h2>
              {mainTab === 'garage' && (
                <div className="flex items-center gap-2.5 mt-1 text-[11px] font-black">
                  <span className="text-amber-300 tabular-nums">
                    🪙 {walletCoins.toLocaleString()}
                  </span>
                  <span className="text-cyan-300 inline-flex items-center gap-1 tabular-nums">
                    <Gem className="w-3 h-3" /> {diamonds.toLocaleString()}
                  </span>
                  <span className="text-emerald-300 text-[10px]">
                    {profile.mode === 'firebase' ? '• Cloud Save ON' : '• Guest (Saved on Device)'}
                  </span>
                </div>
              )}
              {mainTab === 'achievements' && (
                <div className="text-[11px] font-bold text-slate-300 mt-1">
                  {achievements.unlockedIds.length} / {ACHIEVEMENTS.length} Titles Unlocked · Apply 1 Title
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              aria-label="Close Profile and Collection"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 bg-slate-950/60 p-1 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMainTab('profile');
              }}
              className={`py-2 px-1 rounded-xl text-[11px] font-black tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all ${
                mainTab === 'profile'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">PROFILE</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMainTab('achievements');
              }}
              className={`py-2 px-1 rounded-xl text-[11px] font-black tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all ${
                mainTab === 'achievements'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">ACHIEVEMENTS</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setMainTab('garage');
              }}
              className={`py-2 px-1 rounded-xl text-[11px] font-black tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all ${
                mainTab === 'garage'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Bike className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">COLLECTION</span>
            </button>
          </div>
        </div>

        {/* CONTENT BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {mainTab === 'achievements' ? (
            <AchievementsListView
              achievements={achievements}
              onApplyTitle={(titleId) => {
                onApplyTitle(titleId);
                showFeedback(
                  titleId ? 'Title Applied to Profile, Menu & Leaderboard!' : 'Title Removed.',
                  true
                );
              }}
              onClaimAchievement={onClaimAchievement}
              onTriggerConfetti={onTriggerConfetti}
            />
          ) : mainTab === 'profile' ? (
            <>
              {/* Player Identity Card: Large Profile Pic + Player Name + Level Badge */}
              <div className="rounded-2xl bg-slate-900/90 border border-white/15 p-3.5 flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <ProfileFrameAvatar
                    photoUrl={editingProfile ? photoInput : profile.photoUrl}
                    name={editingProfile ? nameInput || profile.name : profile.name}
                    frameId={rank.equippedFrame}
                    conquerorSeasonLabel={
                      rank.equippedConquerorSeasonLabel ||
                      rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
                      undefined
                    }
                    size="lg"
                    shape="rounded"
                  />
                  <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-slate-950 border border-amber-300 flex items-center justify-center text-base shadow-sm z-30">
                    {editingProfile ? flagInput : profile.flag}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-lg sm:text-xl text-white truncate">
                      {profile.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/90 border border-cyan-400/50 text-cyan-200 text-[11px] font-mono font-black tracking-wide shrink-0">
                      <span>UID: {displayUid}</span>
                      <button
                        type="button"
                        onClick={handleCopyUid}
                        aria-label="Copy UID"
                        title={uidCopied ? 'Copied!' : 'Copy UID'}
                        className="ml-0.5 p-0.5 rounded hover:bg-cyan-400/20 text-cyan-300 hover:text-white transition cursor-pointer flex items-center justify-center"
                      >
                        {uidCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500/25 to-green-400/25 border border-emerald-400/70 text-emerald-300 text-[11px] font-black tracking-wide shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
                      <Star className="w-3 h-3 fill-emerald-300 text-emerald-300" />
                      <span>Level {levelBar.level}</span>
                    </span>
                  </div>

                  {/* Applied Achievement Title directly below Player Name */}
                  {achievements.equippedTitleId && (
                    <div className="mt-1">
                      <TitleBadge titleId={achievements.equippedTitleId} variant="profile" />
                    </div>
                  )}

                  <div className="text-[11px] font-bold text-slate-300 truncate mt-0.5">
                    {profile.mode === 'firebase'
                      ? profile.email || `${profile.provider === 'facebook' ? 'Facebook' : 'Google'} Account`
                      : 'Guest Rider (Saved on Device)'}
                  </div>

                  {/* Cloud Sync Indicator */}
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-black">
                    {(cloudSyncStatus === 'synced' || cloudSyncStatus === 'syncing') && (
                      <span className="text-emerald-300 inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        <Cloud className="w-3.5 h-3.5" /> Connected to Firebase - Cloud Save ON
                      </span>
                    )}
                    {cloudSyncStatus === 'offline' && (
                      <span className="text-rose-300 inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        <CloudOff className="w-3.5 h-3.5" /> Offline - Check Your Internet
                      </span>
                    )}
                    {cloudSyncStatus === 'guest' && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          onClose();
                          onOpenLogin();
                        }}
                        className="text-sky-300 hover:text-amber-300 underline underline-offset-2 cursor-pointer"
                      >
                        Saved on Device · Switch to Google Cloud Save →
                      </button>
                    )}
                  </div>
                </div>

                <RankBadge rankId={rankInfo.current.id} size="md" className="shrink-0" />
              </div>

              {/* LEVEL BAR CARD */}
              <div className="rounded-2xl bg-gradient-to-b from-slate-900/95 to-emerald-950/35 border border-emerald-400/45 p-3.5 shadow-[0_0_20px_rgba(16,185,129,0.12)]">
                {/* Above Bar: Current Level + XP Progress */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs sm:text-sm font-black text-emerald-300 tracking-wide">
                    Level {levelBar.level}
                  </span>
                  <span className="text-[11px] font-black text-slate-300 tabular-nums">
                    {levelBar.currentXp.toLocaleString()} / {levelBar.requiredXp.toLocaleString()} XP ({levelBar.percent}%)
                  </span>
                </div>

                {/* Progress Bar + Right Side Next Level */}
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex-1 h-4 rounded-full bg-slate-950/95 border border-emerald-500/35 p-0.5 overflow-hidden shadow-inner"
                    role="progressbar"
                    aria-valuenow={levelBar.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Level ${levelBar.level} progress`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-green-400 to-lime-300 shadow-[0_0_14px_rgba(74,222,128,0.85)] transition-all duration-500"
                      style={{ width: `${levelBar.percent}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-lime-300 shrink-0 whitespace-nowrap">
                    {levelBar.isMaxLevel ? 'MAX' : `Level ${levelBar.nextLevel}`}
                  </span>
                </div>

                {/* Below Bar: Remaining XP + Race XP Rule */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold text-white">
                    {levelBar.isMaxLevel
                      ? 'Maximum Level Reached!'
                      : `${levelBar.xpRemaining.toLocaleString()} XP to Level ${levelBar.nextLevel}`}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-200/80">
                    Win +{RACE_WIN_XP} XP · Lose +{RACE_LOSS_XP} XP · +50 Coins on Level Up
                  </span>
                </div>
              </div>

              {/* Action Row: Achievements + Edit Profile + Close */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setMainTab('achievements');
                  }}
                  className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-500/25 to-yellow-500/20 hover:from-amber-500/35 hover:to-yellow-500/30 text-amber-200 border border-amber-400/55 font-black text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Achievements</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenEditProfile}
                  className={`py-2.5 px-2 rounded-xl font-black text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all ${
                    editingProfile
                      ? 'bg-amber-400 text-amber-950 shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/45'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onClose();
                  }}
                  className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 font-black text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all"
                >
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>Close</span>
                </button>
              </div>

              {feedbackMsg && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-black text-center border ${
                    feedbackMsg.ok
                      ? 'bg-emerald-950/75 border-emerald-400/60 text-emerald-200'
                      : 'bg-rose-950/75 border-rose-400/60 text-rose-200'
                  }`}
                >
                  {feedbackMsg.text}
                </div>
              )}

              {/* Inline Edit Profile Panel (Name, Profile Picture & Flag) */}
              {editingProfile && (
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-2xl bg-slate-900/95 border border-amber-400/50 p-3.5 space-y-3"
                >
                  <div className="text-xs font-black uppercase tracking-wide text-amber-300">
                    Edit Profile
                  </div>

                  {/* Player Name */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Player Name
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Enter Player Name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-600 text-sm font-bold text-white"
                    />
                  </div>

                  {/* Profile Picture Picker */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Choose Profile Picture
                      </span>
                      {photoInput && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setPhotoInput('');
                          }}
                          className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] font-bold cursor-pointer"
                        >
                          Use Initial
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {PROFILE_AVATAR_PRESETS.map((preset) => {
                        const selected = photoInput === preset.token;
                        return (
                          <button
                            key={preset.token}
                            type="button"
                            onClick={() => {
                              sound.playTap();
                              setPhotoInput(preset.token);
                            }}
                            className={`p-1.5 rounded-xl border flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                              selected
                                ? 'bg-emerald-500/25 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)]'
                                : 'bg-slate-950 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-full bg-gradient-to-br ${preset.bgClass} flex items-center justify-center text-base`}
                            >
                              {preset.emoji}
                            </span>
                            <span className="text-[9px] font-bold text-slate-300 truncate max-w-full">
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Country Flag */}
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Country Flag
                    </span>
                    <div className="grid grid-cols-5 gap-1.5">
                      {COUNTRY_FLAGS.map((f) => (
                        <button
                          key={f.code}
                          type="button"
                          onClick={() => setFlagInput(f.flag)}
                          className={`py-1 rounded-xl border text-base cursor-pointer ${
                            flagInput === f.flag
                              ? 'bg-amber-400/25 border-amber-300'
                              : 'bg-slate-950 border-slate-700'
                          }`}
                        >
                          {f.flag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {/* Profile Stats Grid: Total Races, Total Wins, Rank Score, Rank, Total Coins / Diamonds */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Total Races</div>
                  <div className="font-display font-black text-2xl text-white tabular-nums mt-0.5">
                    {profile.totalGames.toLocaleString()}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 tabular-nums">
                    Best Score: {highScore.toLocaleString()}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Total Wins</div>
                  <div className="font-display font-black text-2xl text-emerald-300 tabular-nums mt-0.5 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{(profile.totalWins || 0).toLocaleString()}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 tabular-nums">
                    Distance: {distanceDisplay}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Rank Score</div>
                  <div className="font-display font-black text-2xl text-sky-300 tabular-nums mt-0.5">
                    {rankInfo.totalScore.toLocaleString()}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400">
                    Royal Pass LV {bpInfo.level}/100
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Rank</div>
                  <div
                    className={`font-display font-black text-xl uppercase mt-0.5 leading-tight ${
                      rankInfo.hasReachedBronze ? rankInfo.current.accentText : 'text-slate-200'
                    }`}
                  >
                    {rankInfo.displayName}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400">
                    {battlePass.isPremium ? 'Premium RP Active' : 'Karachi Ranked'}
                  </div>
                </div>

                {/* Total Coins & Diamonds Full-Width Card */}
                <div className="col-span-2 rounded-2xl bg-slate-900/85 border border-amber-400/25 p-3 grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Coins className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Total Coins
                      </div>
                      <div className="font-display font-black text-xl text-amber-300 tabular-nums truncate">
                        {walletCoins.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0 border-l border-white/10 pl-3">
                    <div className="w-9 h-9 rounded-xl bg-cyan-400/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
                      <Gem className="w-5 h-5 text-cyan-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Diamonds
                      </div>
                      <div className="font-display font-black text-xl text-cyan-300 tabular-nums truncate">
                        {diamonds.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* PROFILE FRAMES */}
              <div className="rounded-2xl bg-slate-900/85 border border-amber-400/35 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black uppercase tracking-wide text-amber-300">
                      PROFILE FRAMES ({rank.unlockedFrames.length}/{PROFILE_FRAMES.length})
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      Your equipped frame will appear on your Profile, Leaderboard, and Friends List
                    </div>
                  </div>
                  {rank.unlockedNumberPlate && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-300/40 text-sky-200 text-[9.5px] font-black shrink-0">
                      PLATE: PLT-786
                    </span>
                  )}
                </div>

                {/* No Frame Option */}
                <div
                  className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                    rank.equippedFrame === 'none'
                      ? 'bg-emerald-950/55 border-emerald-400'
                      : 'bg-slate-950/75 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProfileFrameAvatar
                      photoUrl={profile.photoUrl}
                      name={profile.name}
                      frameId="none"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="font-black text-xs text-white truncate">No Frame</div>
                      <div className="text-[10px] font-semibold text-slate-400 truncate">
                        Simple Photo (No Frame)
                      </div>
                    </div>
                  </div>
                  {rank.equippedFrame === 'none' ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black shrink-0">
                      EQUIPPED ✅
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        onEquipProfileFrame('none');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-[10px] font-black cursor-pointer shrink-0"
                    >
                      REMOVE
                    </button>
                  )}
                </div>

                {PROFILE_FRAMES.map((frame) => {
                  const unlocked = rank.unlockedFrames.includes(frame.id);
                  const equipped = rank.equippedFrame === frame.id;
                  return (
                    <div
                      key={frame.id}
                      className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                        equipped
                          ? 'bg-emerald-950/55 border-emerald-400'
                          : unlocked
                            ? 'bg-slate-950/80 border-amber-400/35'
                            : 'bg-slate-950/50 border-white/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ProfileFrameAvatar
                          photoUrl={profile.photoUrl}
                          name={profile.name}
                          frameId={frame.id}
                          conquerorSeasonLabel={
                            frame.id === 'conqueror'
                              ? rank.equippedConquerorSeasonLabel ||
                                rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1] ||
                                'Season 1 Conqueror'
                              : undefined
                          }
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="font-black text-xs text-white truncate">
                            {frame.id === 'conqueror' && rank.conquerorSeasonTitles.length > 0
                              ? `${frame.name} · ${rank.conquerorSeasonTitles[rank.conquerorSeasonTitles.length - 1]}`
                              : frame.name}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-300 truncate">
                            {unlocked
                              ? frame.id === 'conqueror' && rank.conquerorSeasonTitles.length > 0
                                ? `Permanent Frame · ${rank.conquerorSeasonTitles.join(', ')}`
                                : frame.tierLabel
                              : frame.top3Only
                                ? `Locked · Top 3 Only (${frame.requiredScore.toLocaleString()} Score)`
                                : `Locked · ${frame.requiredScore.toLocaleString()} Score`}
                          </div>
                        </div>
                      </div>
                      {equipped ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black shrink-0">
                          EQUIPPED ✅
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            onEquipProfileFrame(frame.id);
                          }}
                          className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10px] font-black cursor-pointer shrink-0"
                        >
                          EQUIP
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 text-[9.5px] font-black shrink-0">
                          LOCKED 🔒
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Special Weekly Tournament 1st Place Frame (shown when unlocked) */}
                {rank.unlockedFrames.includes('weekly-king') && (
                  <div
                    className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                      rank.equippedFrame === 'weekly-king'
                        ? 'bg-emerald-950/55 border-emerald-400'
                        : 'bg-gradient-to-r from-amber-950/75 via-yellow-900/30 to-amber-950/75 border-yellow-400/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProfileFrameAvatar
                        photoUrl={profile.photoUrl}
                        name={profile.name}
                        frameId="weekly-king"
                        size="xs"
                      />
                      <div className="min-w-0">
                        <div className="font-black text-xs text-yellow-200 truncate">
                          👑 {WEEKLY_KING_FRAME_SPEC.name}
                        </div>
                        <div className="text-[10px] font-semibold text-amber-200/85 truncate">
                          {WEEKLY_KING_FRAME_SPEC.tierLabel}
                        </div>
                      </div>
                    </div>
                    {rank.equippedFrame === 'weekly-king' ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black shrink-0">
                        EQUIPPED ✅
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          onEquipProfileFrame('weekly-king');
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10px] font-black cursor-pointer shrink-0"
                      >
                        EQUIP
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Universal Inventory Summary */}
              <div className="rounded-2xl bg-slate-900/75 border border-white/10 p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-200 min-w-0">
                  <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate">
                    {ownedBikeSet.size} Bikes · {myOwnedSkinsCount} Skins · {ownedHelmetSet.size - 1}{' '}
                    Helmets · {ownedJacketSet.size} Jackets · {ownedCharSkinSet.size} Characters
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setMainTab('garage');
                  }}
                  className="text-amber-300 font-black cursor-pointer shrink-0 ml-2"
                >
                  Open →
                </button>
              </div>
            </>
          ) : (
            /* ==================== UNIVERSAL MY COLLECTION / GARAGE ==================== */
            <>
              {/* LIVE IN-RACE RIDER + BIKE PREVIEW */}
              <div className="relative">
                <LiveCollectionPreviewCanvas
                  bikeId={previewBike}
                  skinId={previewSkin}
                  cosmetics={previewCosmetics}
                  riderName={profile.name}
                  bikeCustom={getBikeCustomForBike(bikeCustomState, previewBike)}
                />

                {/* Top-Left Preview Badge */}
                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider border inline-flex items-center gap-1 ${
                      isPreviewingDifferent
                        ? 'bg-sky-500/90 text-slate-950 border-sky-200'
                        : 'bg-emerald-500/90 text-slate-950 border-emerald-200'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {isPreviewingDifferent ? 'LIVE PREVIEW' : 'ACTIVE IN RACE'}
                  </span>
                </div>

                {/* Top-Right CUSTOM + Reset Preview Buttons */}
                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!ownedBikeSet.has(previewBike)) {
                        sound.playDuck();
                        showFeedback(`Unlock ${previewBikeCfg.name} first to customize it!`, false);
                        return;
                      }
                      sound.playTap();
                      setCustomModalBikeId(previewBike);
                    }}
                    className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 border border-yellow-200 text-[10px] font-black text-slate-950 inline-flex items-center gap-1 cursor-pointer shadow"
                  >
                    <Palette className="w-3 h-3" /> CUSTOM
                  </button>
                  {isPreviewingDifferent && (
                    <button
                      type="button"
                      onClick={resetPreviewToEquipped}
                      className="px-2 py-0.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-[9.5px] font-black text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> SHOW EQUIPPED
                    </button>
                  )}
                </div>

                {/* Bottom Active/Preview Loadout Strip */}
                <div className="absolute bottom-2 inset-x-2 rounded-xl bg-slate-950/82 backdrop-blur-xs border border-white/12 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[9.5px] font-extrabold text-slate-200">
                  <span className="truncate">
                    <span className="text-amber-300">{previewBikeCfg.name}</span> · {previewSkinName} ·{' '}
                    {previewHelmetName} · {previewJacketName} · {previewCharName}
                  </span>
                </div>
              </div>

              {/* Action Feedback Banner */}
              {feedbackMsg && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-black text-center border ${
                    feedbackMsg.ok
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                  }`}
                >
                  {feedbackMsg.text}
                </div>
              )}

              {/* 6 UNIVERSAL CATEGORY TABS */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                {(
                  [
                    { id: 'bikes', label: 'BIKES', icon: Bike },
                    { id: 'skins', label: 'SKINS', icon: Palette },
                    { id: 'helmets', label: 'HELMET', icon: Shield },
                    { id: 'jackets', label: 'JACKET', icon: Shirt },
                    { id: 'characters', label: 'CHARACTER', icon: UserIcon },
                    { id: 'trails', label: 'TRAIL', icon: Sparkles },
                  ] as const
                ).map((t) => {
                  const active = garageSubTab === t.id;
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setGarageSubTab(t.id);
                      }}
                      className={`py-1.5 px-1 rounded-xl text-[9.5px] font-black border flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        active
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100 shadow-sm'
                          : 'bg-white/8 text-slate-200 border-white/12 hover:bg-white/15'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 1. BIKES COLLECTION */}
              {garageSubTab === 'bikes' && (
                <div className="space-y-2">
                  {orderedBikes.map((bike) => {
                    const owned = ownedBikeSet.has(bike.id);
                    const equipped = owned && normalizedSelectedBike === bike.id;
                    const isPreviewed = previewBike === bike.id;
                    const canBuyWithCoins = !owned && bike.coinPrice > 0;
                    const canAfford = walletCoins >= bike.coinPrice;

                    return (
                      <div
                        key={bike.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewBike(bike.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15 hover:border-amber-400/50'
                                : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl border border-white/30 flex items-center justify-center shrink-0 text-xs font-black"
                            style={{
                              background: `linear-gradient(135deg, ${bike.primaryColor}, ${bike.secondaryColor})`,
                            }}
                          >
                            {owned ? bike.bikeClass : <Lock className="w-4 h-4 text-white/85" />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-sm text-white truncate">
                                {bike.name}
                              </span>
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-white/10 text-amber-300 shrink-0">
                                {bike.maxKmh} KM/H
                              </span>
                            </div>
                            <div className="text-[10.5px] font-semibold text-slate-300 truncate">
                              {owned
                                ? `${bike.classLabel} · ${bike.soundLabel}`
                                : bike.unlockHint}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {owned && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewBike(bike.id);
                                setCustomModalBikeId(bike.id);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-[10px] font-black uppercase cursor-pointer inline-flex items-center gap-1"
                            >
                              <Palette className="w-3 h-3" /> CUSTOM
                            </button>
                          )}
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playBikeRevPreview(bike.engineProfile);
                                setPreviewBike(bike.id);
                                onSelectBike(bike.id);
                                showFeedback(`${bike.name} Equipped! Saved to Firebase ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : canBuyWithCoins ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewBike(bike.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    `Requires ${bike.coinPrice.toLocaleString()} Coins! (Or unlock via Rank / RP)`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuyBike(bike.id, bike.coinPrice);
                                if (ok) {
                                  sound.playBikeRevPreview(bike.engineProfile);
                                  showFeedback(`${bike.name} Unlocked & Equipped! ✅`);
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              BUY · {bike.coinPrice >= 1000000 ? `${(bike.coinPrice / 1000000).toFixed(1)}M` : bike.coinPrice.toLocaleString()} 🪙
                            </button>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 2. BIKE SKINS / COLOURS COLLECTION */}
              {garageSubTab === 'skins' && (
                <div className="space-y-2">
                  {/* Default Factory Paint */}
                  <div
                    onClick={() => {
                      sound.playTap();
                      setPreviewSkin('default');
                    }}
                    className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer ${
                      shop.equippedSkin === 'default'
                        ? 'bg-emerald-950/55 border-emerald-400'
                        : previewSkin === 'default'
                          ? 'bg-sky-950/50 border-sky-400'
                          : 'bg-slate-900/85 border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl border-2 border-white/60 bg-gradient-to-br from-slate-600 to-slate-900 flex items-center justify-center text-sm shrink-0">
                        🎨
                      </span>
                      <div className="min-w-0">
                        <div className="font-black text-sm text-white">Default Bike Paint</div>
                        <div className="text-[10.5px] text-slate-300">Original Factory Bike Colour</div>
                      </div>
                    </div>
                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      {shop.equippedSkin === 'default' ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setPreviewSkin('default');
                            onEquipSkin('default');
                            showFeedback('Default Bike Colour Equipped! ✅');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                        >
                          EQUIP
                        </button>
                      )}
                    </div>
                  </div>

                  {BIKE_SKINS.map((skin) => {
                    const owned = shop.ownedSkins.includes(skin.id);
                    const equipped = owned && shop.equippedSkin === skin.id;
                    const isPreviewed = previewSkin === skin.id;
                    const canAfford = walletCoins >= skin.price;

                    return (
                      <div
                        key={skin.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewSkin(skin.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15'
                                : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl border-2 border-white/80 shrink-0 flex items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.secondaryColor})`,
                            }}
                          >
                            {!owned && <Lock className="w-3.5 h-3.5 text-white drop-shadow" />}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-sm text-white truncate">{skin.name}</div>
                            <div className="text-[10.5px] text-slate-300 truncate">
                              {skin.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewSkin(skin.id);
                                onEquipSkin(skin.id);
                                showFeedback(`${skin.name} Equipped! Active in Race ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewSkin(skin.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    `Requires ${skin.price.toLocaleString()} Coins!`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuySkin(skin.id, skin.price);
                                if (ok) {
                                  sound.playMissionComplete();
                                  showFeedback(`${skin.name} Purchased & Equipped! ✅`);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              BUY · {skin.price.toLocaleString()} 🪙
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 3. HELMETS COLLECTION */}
              {garageSubTab === 'helmets' && (
                <div className="space-y-2">
                  {COLLECTION_HELMETS.map((helmet) => {
                    const owned = Boolean(helmet.isDefault) || ownedHelmetSet.has(helmet.id);
                    const equipped = owned && battlePass.cosmetics.helmet === helmet.id;
                    const isPreviewed = previewHelmet === helmet.id;
                    const canBuy = !owned && Boolean(helmet.coinPrice || helmet.diamondPrice);
                    const canAfford = helmet.coinPrice
                      ? walletCoins >= helmet.coinPrice
                      : helmet.diamondPrice
                        ? diamonds >= helmet.diamondPrice
                        : false;

                    return (
                      <div
                        key={helmet.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewHelmet(helmet.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15'
                                : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl border border-white/25 flex items-center justify-center text-lg shrink-0"
                            style={{ background: `${helmet.accentColor}28` }}
                          >
                            {helmet.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-sm text-white truncate">
                              {helmet.name}
                            </div>
                            <div className="text-[10.5px] text-slate-300 truncate">
                              {owned ? helmet.subtitle : `${helmet.unlockLabel} · ${helmet.subtitle}`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewHelmet(helmet.id);
                                onEquipHelmet(helmet.id);
                                showFeedback(`${helmet.name} Equipped! Active in Race ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : canBuy ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewHelmet(helmet.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    helmet.diamondPrice
                                      ? `Requires ${helmet.diamondPrice} 💎 Diamonds!`
                                      : `Requires ${helmet.coinPrice?.toLocaleString()} Coins!`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuyHelmet(helmet.id);
                                if (ok) {
                                  sound.playMissionComplete();
                                  showFeedback(`${helmet.name} Unlocked & Equipped! ✅`);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? helmet.diamondPrice
                                    ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 border-cyan-100'
                                    : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              {helmet.diamondPrice
                                ? `BUY · ${helmet.diamondPrice} 💎`
                                : `BUY · ${helmet.coinPrice?.toLocaleString()} 🪙`}
                            </button>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 4. JACKETS COLLECTION */}
              {garageSubTab === 'jackets' && (
                <div className="space-y-2">
                  {COLLECTION_JACKETS.map((jacket) => {
                    const owned = Boolean(jacket.isDefault) || ownedJacketSet.has(jacket.id);
                    const equipped = owned && battlePass.cosmetics.jacket === jacket.id;
                    const isPreviewed = previewJacket === jacket.id;
                    const canBuy = !owned && Boolean(jacket.coinPrice || jacket.diamondPrice);
                    const canAfford = jacket.coinPrice
                      ? walletCoins >= jacket.coinPrice
                      : jacket.diamondPrice
                        ? diamonds >= jacket.diamondPrice
                        : false;

                    return (
                      <div
                        key={jacket.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewJacket(jacket.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15'
                                : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl border-2 flex items-center justify-center text-lg shrink-0"
                            style={{
                              background: jacket.primaryColor,
                              borderColor: jacket.accentColor,
                            }}
                          >
                            {jacket.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-sm text-white truncate">
                              {jacket.name}
                            </div>
                            <div className="text-[10.5px] text-slate-300 truncate">
                              {owned ? jacket.subtitle : `${jacket.unlockLabel} · ${jacket.subtitle}`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewJacket(jacket.id);
                                onEquipJacket(jacket.id);
                                showFeedback(`${jacket.name} Equipped! Active in Race ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : canBuy ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewJacket(jacket.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    jacket.diamondPrice
                                      ? `Requires ${jacket.diamondPrice} 💎 Diamonds!`
                                      : `Requires ${jacket.coinPrice?.toLocaleString()} Coins!`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuyJacket(jacket.id);
                                if (ok) {
                                  sound.playMissionComplete();
                                  showFeedback(`${jacket.name} Unlocked & Equipped! ✅`);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? jacket.diamondPrice
                                    ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 border-cyan-100'
                                    : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              {jacket.diamondPrice
                                ? `BUY · ${jacket.diamondPrice} 💎`
                                : `BUY · ${jacket.coinPrice?.toLocaleString()} 🪙`}
                            </button>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 5. CHARACTER SKINS COLLECTION */}
              {garageSubTab === 'characters' && (
                <div className="space-y-2">
                  {COLLECTION_CHARACTER_SKINS.map((charItem) => {
                    const owned = Boolean(charItem.isDefault) || ownedCharSkinSet.has(charItem.id);
                    const equipped = owned && equippedCharSkin === charItem.id;
                    const isPreviewed = previewCharSkin === charItem.id;
                    const canBuy = !owned && Boolean(charItem.coinPrice || charItem.diamondPrice);
                    const canAfford = charItem.coinPrice
                      ? walletCoins >= charItem.coinPrice
                      : charItem.diamondPrice
                        ? diamonds >= charItem.diamondPrice
                        : false;

                    return (
                      <div
                        key={charItem.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewCharSkin(charItem.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15'
                                : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl border-2 flex items-center justify-center text-lg shrink-0"
                            style={{
                              background: charItem.primaryColor,
                              borderColor: charItem.accentColor,
                            }}
                          >
                            {charItem.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-sm text-white truncate">
                                {charItem.name}
                              </span>
                              {charItem.badge && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[8.5px] font-black shrink-0">
                                  {charItem.badge}
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-slate-300 truncate">
                              {owned
                                ? charItem.subtitle
                                : `${charItem.unlockLabel} · ${charItem.subtitle}`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewCharSkin(charItem.id);
                                onEquipCharacterSkin(charItem.id);
                                showFeedback(`${charItem.name} Equipped! Active in Race ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : canBuy ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewCharSkin(charItem.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    charItem.diamondPrice
                                      ? `Requires ${charItem.diamondPrice} 💎 Diamonds!`
                                      : `Requires ${charItem.coinPrice?.toLocaleString()} Coins!`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuyCharacterSkin(charItem.id);
                                if (ok) {
                                  sound.playMissionComplete();
                                  showFeedback(`${charItem.name} Unlocked & Equipped! ✅`);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? charItem.diamondPrice
                                    ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 border-cyan-100'
                                    : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              {charItem.diamondPrice
                                ? `BUY · ${charItem.diamondPrice} 💎`
                                : `BUY · ${charItem.coinPrice?.toLocaleString()} 🪙`}
                            </button>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 6. TRAILS COLLECTION */}
              {garageSubTab === 'trails' && (
                <div className="space-y-2">
                  {COLLECTION_TRAILS.map((trail) => {
                    const owned = Boolean(trail.isDefault) || ownedTrailSet.has(trail.id);
                    const equipped = owned && battlePass.cosmetics.trail === trail.id;
                    const isPreviewed = previewTrail === trail.id;
                    const canBuy = !owned && Boolean(trail.coinPrice || trail.diamondPrice);
                    const canAfford = trail.coinPrice
                      ? walletCoins >= trail.coinPrice
                      : trail.diamondPrice
                        ? diamonds >= trail.diamondPrice
                        : false;

                    return (
                      <div
                        key={trail.id}
                        onClick={() => {
                          sound.playTap();
                          setPreviewTrail(trail.id);
                        }}
                        className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          equipped
                            ? 'bg-emerald-950/55 border-emerald-400'
                            : isPreviewed
                              ? 'bg-sky-950/50 border-sky-400'
                              : owned
                                ? 'bg-slate-900/85 border-white/15'
                                : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-xl bg-gradient-to-r ${trail.gradient} border border-white/60 shrink-0 flex items-center justify-center`}
                          >
                            {!owned && <Lock className="w-3.5 h-3.5 text-white drop-shadow" />}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-sm text-white truncate">
                              {trail.name}
                            </div>
                            <div className="text-[10.5px] text-slate-300 truncate">
                              {owned ? trail.subtitle : `${trail.unlockLabel} · ${trail.subtitle}`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          {equipped ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                setPreviewTrail(trail.id);
                                onEquipTrail(trail.id);
                                showFeedback(`${trail.name} Equipped! Active in Race ✅`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                            >
                              EQUIP
                            </button>
                          ) : canBuy ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewTrail(trail.id);
                                if (!canAfford) {
                                  sound.playDuck();
                                  showFeedback(
                                    trail.diamondPrice
                                      ? `Requires ${trail.diamondPrice} 💎 Diamonds!`
                                      : `Requires ${trail.coinPrice?.toLocaleString()} Coins!`,
                                    false
                                  );
                                  return;
                                }
                                const ok = onBuyTrail(trail.id);
                                if (ok) {
                                  sound.playMissionComplete();
                                  showFeedback(`${trail.name} Unlocked & Equipped! ✅`);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                                canAfford
                                  ? trail.diamondPrice
                                    ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 border-cyan-100'
                                    : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-yellow-100'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              }`}
                            >
                              {trail.diamondPrice
                                ? `BUY · ${trail.diamondPrice} 💎`
                                : `BUY · ${trail.coinPrice?.toLocaleString()} 🪙`}
                            </button>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* BIKE CUSTOM STUDIO MODAL */}
      {customModalBikeId && (
        <BikeCustomModal
          bikeId={customModalBikeId}
          bikeCustomState={bikeCustomState}
          equippedSkin={shop.equippedSkin}
          bpCosmetics={battlePass.cosmetics}
          riderName={profile.name}
          walletCoins={walletCoins}
          diamonds={diamonds}
          onBuyOption={onBuyBikeCustomOption}
          onSave={(bId, cfg) => {
            onSaveBikeCustom(bId, cfg);
            showFeedback('Custom Bike Saved to Firebase! ✅');
          }}
          onClose={() => setCustomModalBikeId(null)}
        />
      )}
    </div>
  );
};
