// Karachi 7-Tier Rank System (Total Score, Never Resets · No Daily Limit · No Minus Score)
// Conqueror Rank requires 150,000 Score; Top 3 Conqueror Title + Golden Frame limited to first 3 players per 30-day Season.

import { GarageBikeId } from './config';

export type RankId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'crown'
  | 'conqueror';

export type ProfileFrameId =
  | 'none'
  | 'platinum'
  | 'diamond'
  | 'crown'
  | 'conqueror'
  | 'weekly-king';

export const CONQUEROR_MIN_SCORE = 150000;
export const CONQUEROR_TOP_SLOTS_LIMIT = 3;
export const CONQUEROR_SEASON_DURATION_DAYS = 30;
export const CONQUEROR_SEASON_DURATION_MS = CONQUEROR_SEASON_DURATION_DAYS * 24 * 60 * 60 * 1000;
// Fixed global UTC anchor so Season 1 starts on 2026-11-24 and auto-resets every 30 days across all players
export const CONQUEROR_SEASON_EPOCH_MS = Date.UTC(2026, 10, 24, 0, 0, 0);

export interface ConquerorSeasonInfo {
  seasonNumber: number;
  seasonId: string;
  label: string; // e.g. "Season 1"
  conquerorTitleLabel: string; // e.g. "Season 1 Conqueror"
  startMs: number;
  endMs: number;
  daysRemaining: number;
}

export function getCurrentConquerorSeasonInfo(nowMs = Date.now()): ConquerorSeasonInfo {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const elapsed = Math.max(0, safeNow - CONQUEROR_SEASON_EPOCH_MS);
  const seasonNumber = Math.min(999, Math.floor(elapsed / CONQUEROR_SEASON_DURATION_MS) + 1);
  const startMs = CONQUEROR_SEASON_EPOCH_MS + (seasonNumber - 1) * CONQUEROR_SEASON_DURATION_MS;
  const endMs = startMs + CONQUEROR_SEASON_DURATION_MS;
  const msLeft = Math.max(0, endMs - safeNow);
  const daysRemaining = Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  return {
    seasonNumber,
    seasonId: `season-${seasonNumber}`,
    label: `Season ${seasonNumber}`,
    conquerorTitleLabel: `Season ${seasonNumber} Conqueror`,
    startMs,
    endMs,
    daysRemaining,
  };
}

export function getConquerorSlotStatusMessage(usedSlots: number): {
  isFull: boolean;
  used: number;
  remaining: number;
  text: string;
} {
  const used = Math.max(0, Math.min(CONQUEROR_TOP_SLOTS_LIMIT, Math.floor(usedSlots)));
  const remaining = Math.max(0, CONQUEROR_TOP_SLOTS_LIMIT - used);
  if (used >= CONQUEROR_TOP_SLOTS_LIMIT) {
    return {
      isFull: true,
      used: CONQUEROR_TOP_SLOTS_LIMIT,
      remaining: 0,
      text: 'Top 3 Slots Full - Only Rank Will Be Given Now, No Frame',
    };
  }
  return {
    isFull: false,
    used,
    remaining,
    text: `Conqueror Frame Is For Top 3 Players Only - ${used}/${CONQUEROR_TOP_SLOTS_LIMIT} Slots Full - ${remaining} ${remaining === 1 ? 'Slot' : 'Slots'} Remaining`,
  };
}

export function formatOrdinalRank(rankNumber: number): string {
  const n = Math.max(1, Math.floor(rankNumber));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export interface ProfileFrameSpec {
  id: Exclude<ProfileFrameId, 'none'>;
  name: string;
  tierLabel: string;
  description: string;
  requiredRankId: RankId;
  requiredScore: number;
  top3Only?: boolean;
}

export const PROFILE_FRAMES: ProfileFrameSpec[] = [
  {
    id: 'platinum',
    name: 'Platinum Frame',
    tierLabel: 'Upgraded Frame',
    description: 'Metallic Platinum Rim · Ice Chrome Accents',
    requiredRankId: 'platinum',
    requiredScore: 12000,
  },
  {
    id: 'diamond',
    name: 'Diamond Frame',
    tierLabel: 'Standard Frame',
    description: 'Crystal Diamond Border · Clean Cyan Edge',
    requiredRankId: 'diamond',
    requiredScore: 15000,
  },
  {
    id: 'crown',
    name: 'Crown Frame',
    tierLabel: 'Premium Royal Frame',
    description: 'Royal Crown Crest · Purple & Gold Ornate Rim',
    requiredRankId: 'crown',
    requiredScore: 20000,
  },
  {
    id: 'conqueror',
    name: 'Conqueror Frame',
    tierLabel: 'Top 3 Only · Golden Glow Frame',
    description: 'First 3 Players Only (150,000 Score) · Permanent Season Label',
    requiredRankId: 'conqueror',
    requiredScore: CONQUEROR_MIN_SCORE,
    top3Only: true,
  },
];

export const WEEKLY_KING_FRAME_SPEC: ProfileFrameSpec = {
  id: 'weekly-king',
  name: 'Weekly King Frame',
  tierLabel: 'Weekly Tournament 1st Place Frame',
  description: 'Special Golden Crown Frame · Won by 1st Place in Weekly Tournament (50,000 Score Target)',
  requiredRankId: 'conqueror',
  requiredScore: 50000,
};

export function getProfileFrameSpec(
  frameId: ProfileFrameId
): ProfileFrameSpec | null {
  if (frameId === 'none') return null;
  if (frameId === 'weekly-king') return WEEKLY_KING_FRAME_SPEC;
  return PROFILE_FRAMES.find((f) => f.id === frameId) ?? null;
}

export interface RankTierSpec {
  id: RankId;
  name: string;
  shortName: string;
  minScore: number;
  subtitle: string;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardBikeId?: GarageBikeId;
  rewardBikeLabel?: string;
  rewardNumberPlate?: string;
  rewardFrameId?: Exclude<ProfileFrameId, 'none'>;
  rewardSummary: string;
  barGradient: string;
  accentText: string;
  borderColor: string;
  glowRgba: string;
}

export const RANK_TIERS: RankTierSpec[] = [
  {
    id: 'bronze',
    name: 'Bronze Rider',
    shortName: 'Bronze',
    minScore: 2000,
    subtitle: 'Karachi Street Starter',
    rewardCoins: 0,
    rewardDiamonds: 0,
    rewardBikeId: 'v900-cx',
    rewardBikeLabel: 'Normal Bike (V900 CX)',
    rewardSummary: 'Normal Bike (V900 CX)',
    barGradient: 'from-amber-700 via-orange-600 to-amber-500',
    accentText: 'text-amber-300',
    borderColor: 'border-amber-600/80',
    glowRgba: 'rgba(180, 83, 9, 0.55)',
  },
  {
    id: 'silver',
    name: 'Silver Rider',
    shortName: 'Silver',
    minScore: 5000,
    subtitle: 'Saddar Speedster',
    rewardCoins: 1000,
    rewardDiamonds: 0,
    rewardSummary: '1,000 Coins',
    barGradient: 'from-slate-300 via-white to-slate-400',
    accentText: 'text-slate-100',
    borderColor: 'border-slate-300/85',
    glowRgba: 'rgba(203, 213, 225, 0.6)',
  },
  {
    id: 'gold',
    name: 'Gold Rider',
    shortName: 'Gold',
    minScore: 8000,
    subtitle: 'Tariq Road Pro',
    rewardCoins: 1500,
    rewardDiamonds: 0,
    rewardBikeId: 'ky-400t',
    rewardBikeLabel: 'Normal Bike (KY 400T)',
    rewardSummary: '1,500 Coins + Normal Bike (KY 400T)',
    barGradient: 'from-yellow-300 via-amber-400 to-orange-500',
    accentText: 'text-yellow-300',
    borderColor: 'border-amber-300/90',
    glowRgba: 'rgba(250, 204, 21, 0.68)',
  },
  {
    id: 'platinum',
    name: 'Platinum Rider',
    shortName: 'Platinum',
    minScore: 12000,
    subtitle: 'Clifton Highway Ace',
    rewardCoins: 2000,
    rewardDiamonds: 0,
    rewardBikeId: 'cx-750f',
    rewardBikeLabel: 'Upgraded Bike (CX 750F)',
    rewardNumberPlate: 'PLT-786',
    rewardFrameId: 'platinum',
    rewardSummary: 'Number Plate + 2,000 Coins + CX 750F Bike + Platinum Frame',
    barGradient: 'from-cyan-300 via-sky-400 to-blue-600',
    accentText: 'text-sky-300',
    borderColor: 'border-sky-300/90',
    glowRgba: 'rgba(56, 189, 248, 0.72)',
  },
  {
    id: 'diamond',
    name: 'Diamond Rider',
    shortName: 'Diamond',
    minScore: 15000,
    subtitle: 'Super Highway Legend',
    rewardCoins: 5000,
    rewardDiamonds: 0,
    rewardFrameId: 'diamond',
    rewardSummary: '5,000 Coins + Diamond Frame',
    barGradient: 'from-cyan-200 via-indigo-300 to-fuchsia-400',
    accentText: 'text-cyan-200',
    borderColor: 'border-cyan-200/95',
    glowRgba: 'rgba(103, 232, 249, 0.8)',
  },
  {
    id: 'crown',
    name: 'Crown Rider',
    shortName: 'Crown',
    minScore: 20000,
    subtitle: 'Royal Karachi Racer',
    rewardCoins: 0,
    rewardDiamonds: 0,
    rewardBikeId: 'valkyrie',
    rewardBikeLabel: 'Golden Bike (VALKYRIE)',
    rewardFrameId: 'crown',
    rewardSummary: 'Golden Bike + Crown Frame',
    barGradient: 'from-fuchsia-400 via-amber-400 to-yellow-300',
    accentText: 'text-fuchsia-200',
    borderColor: 'border-fuchsia-400/90',
    glowRgba: 'rgba(217, 70, 239, 0.82)',
  },
  {
    id: 'conqueror',
    name: 'Conqueror',
    shortName: 'Conqueror',
    minScore: CONQUEROR_MIN_SCORE,
    subtitle: 'Top 3 Only Title & Golden Frame · 30-Day Season',
    rewardCoins: 0,
    rewardDiamonds: 1000,
    rewardFrameId: 'conqueror',
    rewardSummary: '1,000 Diamonds · Golden Frame & Title For Top 3 Only!',
    barGradient: 'from-yellow-200 via-amber-400 to-orange-500',
    accentText: 'text-amber-200',
    borderColor: 'border-yellow-200',
    glowRgba: 'rgba(253, 224, 71, 0.96)',
  },
];

export interface RankProgressInfo {
  current: RankTierSpec;
  next: RankTierSpec | null;
  currentIndex: number; // -1 if totalScore < 2000 (not yet Bronze Rider)
  hasReachedBronze: boolean;
  displayName: string;
  totalScore: number;
  remainingToNext: number;
  progressPct: number;
  isMaxRank: boolean;
}

const VALID_RANK_IDS: RankId[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'crown',
  'conqueror',
];

const VALID_FRAME_IDS: ProfileFrameId[] = [
  'none',
  'platinum',
  'diamond',
  'crown',
  'conqueror',
  'weekly-king',
];

export function normalizeRankId(raw: string | null | undefined): RankId {
  if (raw === 'king') return 'conqueror';
  if (raw && VALID_RANK_IDS.includes(raw as RankId)) {
    return raw as RankId;
  }
  return 'bronze';
}

export function normalizeProfileFrameId(raw: string | null | undefined): ProfileFrameId {
  if (raw && VALID_FRAME_IDS.includes(raw as ProfileFrameId)) {
    return raw as ProfileFrameId;
  }
  return 'none';
}

export function getRankSpecById(id: RankId): RankTierSpec {
  const norm = normalizeRankId(id);
  return RANK_TIERS.find((r) => r.id === norm) ?? RANK_TIERS[0];
}

export function getRankForScore(totalScore: number): RankTierSpec {
  const safe = Math.max(0, Math.floor(totalScore));
  let matched = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (safe >= tier.minScore) {
      matched = tier;
    }
  }
  return matched;
}

export function getRankProgress(totalScore: number): RankProgressInfo {
  const safe = Math.max(0, Math.floor(totalScore));
  let idx = -1;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safe >= RANK_TIERS[i].minScore) {
      idx = i;
    }
  }

  // Player has not yet reached Bronze Rider (2,000 Score)
  if (idx === -1) {
    const first = RANK_TIERS[0];
    const remainingToNext = Math.max(0, first.minScore - safe);
    const progressPct = Math.max(0, Math.min(100, Math.round((safe / first.minScore) * 100)));
    return {
      current: first,
      next: first,
      currentIndex: -1,
      hasReachedBronze: false,
      displayName: 'Unranked Rider',
      totalScore: safe,
      remainingToNext,
      progressPct,
      isMaxRank: false,
    };
  }

  const current = RANK_TIERS[idx];
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  if (!next) {
    return {
      current,
      next: null,
      currentIndex: idx,
      hasReachedBronze: true,
      displayName: current.name,
      totalScore: safe,
      remainingToNext: 0,
      progressPct: 100,
      isMaxRank: true,
    };
  }

  const span = Math.max(1, next.minScore - current.minScore);
  const earnedInTier = Math.max(0, safe - current.minScore);
  const remainingToNext = Math.max(0, next.minScore - safe);
  const progressPct = Math.max(4, Math.min(100, Math.round((earnedInTier / span) * 100)));

  return {
    current,
    next,
    currentIndex: idx,
    hasReachedBronze: true,
    displayName: current.name,
    totalScore: safe,
    remainingToNext,
    progressPct,
    isMaxRank: false,
  };
}

export interface RankState {
  totalScore: number;
  claimedRankIds: RankId[];
  pendingRankUps: RankId[];
  unlockedFrames: Exclude<ProfileFrameId, 'none'>[];
  equippedFrame: ProfileFrameId;
  unlockedNumberPlate: boolean;
  // 30-Day Top-3 Conqueror Season tracking (NO daily limit, NO minus score)
  conquerorSeasonNumber: number;
  conquerorSeasonScore: number;
  conquerorSlotNumber: number; // 0 = not Top 3 this season, 1 | 2 | 3 = Top 3 Conqueror slot
  conquerorReachedAt: number; // epoch ms when player reached 150,000 in current season (0 if not yet)
  conquerorSeasonTitles: string[]; // permanent earned titles e.g. ["Season 1 Conqueror"]
  equippedConquerorSeasonLabel: string; // e.g. "Season 1 Conqueror" displayed on Golden Frame
}

export function loadRankState(seedHighScore = 0): RankState {
  const safeScore = Math.max(0, Math.floor(seedHighScore));
  const season = getCurrentConquerorSeasonInfo();
  return {
    totalScore: safeScore,
    claimedRankIds: [],
    pendingRankUps: [],
    unlockedFrames: [],
    equippedFrame: 'none',
    unlockedNumberPlate: false,
    conquerorSeasonNumber: season.seasonNumber,
    conquerorSeasonScore: season.seasonNumber === 1 ? safeScore : 0,
    conquerorSlotNumber: 0,
    conquerorReachedAt: 0,
    conquerorSeasonTitles: [],
    equippedConquerorSeasonLabel: '',
  };
}

export function saveRankState(_state: RankState) {
  // Persisted strictly in Firebase Firestore
}

/**
 * Checks if a new 30-day Season has started.
 * On Season Reset: Top 3 Conqueror slots re-open for the new season (conquerorSeasonScore resets to 0),
 * while previous Top 3 winners PERMANENTLY keep their Conqueror Golden Frame + "Season X Conqueror" label
 * and career Total Score never decreases.
 */
export function syncRankWithCurrentSeason(prev: RankState, nowMs = Date.now()): RankState {
  const currentSeason = getCurrentConquerorSeasonInfo(nowMs);
  if (prev.conquerorSeasonNumber === currentSeason.seasonNumber) {
    return prev;
  }
  return {
    ...prev,
    conquerorSeasonNumber: currentSeason.seasonNumber,
    conquerorSeasonScore: 0,
    conquerorSlotNumber: 0,
    conquerorReachedAt: 0,
  };
}

/**
 * Returns every Rank tier whose score requirement is met by totalScore
 * and whose one-time reward has NOT been granted yet.
 */
export function getUnclaimedReachedTiers(
  totalScore: number,
  claimedRankIds: RankId[]
): RankTierSpec[] {
  const safe = Math.max(0, Math.floor(totalScore));
  return RANK_TIERS.filter(
    (tier) => safe >= tier.minScore && !claimedRankIds.includes(tier.id)
  );
}

/**
 * Adds a finished run's score to persistent Total Score & Current Season Conqueror Score.
 * NO Daily Limit, NO Minus Score (score only ever increases).
 */
export function applyRunScoreToRank(prev: RankState, runScore: number): RankState {
  const synced = syncRankWithCurrentSeason(prev);
  const delta = Math.max(0, Math.floor(runScore));
  if (delta <= 0) return synced;
  const nextTotalScore = synced.totalScore + delta;
  const nextSeasonScore = synced.conquerorSeasonScore + delta;
  const reachedNow =
    nextSeasonScore >= CONQUEROR_MIN_SCORE && synced.conquerorReachedAt === 0
      ? Date.now()
      : synced.conquerorReachedAt;
  return {
    ...synced,
    totalScore: nextTotalScore,
    conquerorSeasonScore: nextSeasonScore,
    conquerorReachedAt: reachedNow,
  };
}
