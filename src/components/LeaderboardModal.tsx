import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Crown,
  Infinity as InfinityIcon,
  Medal,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  RealLeaderboardEntry,
  getCachedLeaderboardEntry,
  subscribeRealLeaderboard,
} from '../game/leaderboard';
import {
  CONQUEROR_MIN_SCORE,
  ProfileFrameId,
  formatOrdinalRank,
  getConquerorSlotStatusMessage,
  getCurrentConquerorSeasonInfo,
} from '../game/rank';
import {
  ConquerorSlotRecord,
  subscribeConquerorSeasonSlots,
} from '../game/conquerorSeason';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { TitleBadge } from './TitleBadge';
import { sound } from '../game/sound';

export type LeaderboardTab = 'mission' | 'endless' | 'conqueror';

interface LeaderboardModalProps {
  currentUserUid?: string | null;
  currentPlayerName?: string;
  currentPlayerFlag?: string;
  currentIsGuest?: boolean;
  currentMissionsCompleted?: number;
  currentEndlessDistance?: number;
  currentTotalScore?: number;
  currentConquerorSeasonScore?: number;
  currentConquerorSlotNumber?: number;
  currentConquerorSeasonLabel?: string;
  currentConquerorReachedAt?: number;
  currentPhotoUrl?: string;
  currentEquippedFrame?: ProfileFrameId;
  currentEquippedTitleId?: string | null;
  initialTab?: LeaderboardTab;
  onClose: () => void;
}

interface ConquerorDisplayRow {
  uid: string;
  name: string;
  flag: string;
  score: number;
  isTop3: boolean;
  isGuest?: boolean;
  slotNumber: number; // 1 | 2 | 3 for Top 3, 0 for 4th+
  rankNumber: number; // 1, 2, 3, 4, 5, 6...
  seasonLabel: string; // e.g. "Season 1 Conqueror" (ONLY for Top 3)
  equippedFrame: ProfileFrameId;
  equippedTitleId: string;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  currentUserUid = null,
  currentPlayerName = 'Guest Rider',
  currentPlayerFlag = '🇵🇰',
  currentIsGuest = false,
  currentMissionsCompleted = 0,
  currentEndlessDistance = 0,
  currentTotalScore = 0,
  currentConquerorSeasonScore = 0,
  currentConquerorSlotNumber = 0,
  currentConquerorSeasonLabel = '',
  currentConquerorReachedAt = 0,
  currentPhotoUrl = '',
  currentEquippedFrame = 'none',
  currentEquippedTitleId = null,
  initialTab = 'mission',
  onClose,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [entries, setEntries] = useState<RealLeaderboardEntry[]>([]);
  const [seasonSlots, setSeasonSlots] = useState<ConquerorSlotRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const season = useMemo(() => getCurrentConquerorSeasonInfo(), []);
  const slotStatus = useMemo(
    () => getConquerorSlotStatusMessage(seasonSlots.length),
    [seasonSlots.length]
  );

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    const unsubLeaderboard = subscribeRealLeaderboard(
      (realPlayers) => {
        setEntries(realPlayers);
        setLoading(false);
        setErrorMsg(null);
      },
      (msg) => {
        setLoading(false);
        setErrorMsg(msg);
      }
    );
    const unsubSlots = subscribeConquerorSeasonSlots(season.seasonNumber, (slots) => {
      setSeasonSlots(slots);
    });
    return () => {
      unsubLeaderboard();
      unsubSlots();
    };
  }, [season.seasonNumber]);

  // Authoritative lookup map of current Season's Top 3 Conqueror slot winners
  const top3ByUid = useMemo(() => {
    const map = new Map<string, ConquerorSlotRecord>();
    for (const slot of seasonSlots) {
      map.set(slot.uid, slot);
    }
    return map;
  }, [seasonSlots]);

  // Merge current signed-in player's freshest local values (Google OR Guest) so they are ALWAYS visible immediately
  const mergedEntries = useMemo(() => {
    const cachedSelf = getCachedLeaderboardEntry(currentUserUid);
    const nowMs = Date.now();
    let foundSelf = false;
    const mapped = entries.map((entry) => {
      if (currentUserUid && entry.uid === currentUserUid) {
        foundSelf = true;
        return {
          ...entry,
          name: (currentPlayerName || entry.name || 'Karachi Rider').trim() || entry.name,
          flag: currentPlayerFlag || entry.flag || '🇵🇰',
          score: Math.max(entry.score, currentTotalScore, cachedSelf?.score ?? 0),
          missionScore: Math.max(entry.missionScore, cachedSelf?.missionScore ?? 0),
          endlessScore: Math.max(entry.endlessScore, cachedSelf?.endlessScore ?? 0),
          coins: cachedSelf ? cachedSelf.coins : entry.coins,
          level: Math.max(entry.level, cachedSelf?.level ?? 1),
          lastPlayed: entry.lastPlayed || cachedSelf?.lastPlayed || entry.createdAtMs,
          createdAtMs: entry.createdAtMs || cachedSelf?.createdAtMs || nowMs,
          missionsCompleted: Math.max(entry.missionsCompleted, currentMissionsCompleted),
          endlessDistance: Math.max(entry.endlessDistance, currentEndlessDistance),
          totalScore: Math.max(entry.totalScore, currentTotalScore),
          conquerorSeasonScore: Math.max(entry.conquerorSeasonScore, currentConquerorSeasonScore),
          conquerorSlotNumber: Math.max(entry.conquerorSlotNumber, currentConquerorSlotNumber),
          conquerorSeasonLabel: currentConquerorSeasonLabel || entry.conquerorSeasonLabel,
          conquerorReachedAt:
            entry.conquerorReachedAt > 0 && currentConquerorReachedAt > 0
              ? Math.min(entry.conquerorReachedAt, currentConquerorReachedAt)
              : entry.conquerorReachedAt || currentConquerorReachedAt,
          equippedFrame: currentEquippedFrame,
          equippedTitleId: currentEquippedTitleId ?? '',
          isGuest: currentIsGuest,
        };
      }
      return entry;
    });

    if (currentUserUid && !foundSelf) {
      mapped.push({
        uid: currentUserUid,
        name:
          (currentPlayerName || (currentIsGuest ? 'Guest Rider' : 'Karachi Rider')).trim() ||
          (currentIsGuest ? 'Guest Rider' : 'Karachi Rider'),
        flag: currentPlayerFlag || '🇵🇰',
        score: Math.max(0, Math.floor(currentTotalScore), cachedSelf?.score ?? 0),
        missionScore: cachedSelf?.missionScore ?? 0,
        endlessScore: cachedSelf?.endlessScore ?? Math.max(0, Math.floor(currentEndlessDistance)),
        coins: cachedSelf?.coins ?? 0,
        level: cachedSelf?.level ?? 1,
        lastPlayed: cachedSelf?.lastPlayed ?? nowMs,
        createdAtMs: cachedSelf?.createdAtMs ?? nowMs,
        missionsCompleted: Math.max(0, Math.floor(currentMissionsCompleted)),
        endlessDistance: Math.max(0, Math.floor(currentEndlessDistance)),
        equippedFrame: currentEquippedFrame,
        totalScore: Math.max(0, Math.floor(currentTotalScore)),
        conquerorSeasonNumber: season.seasonNumber,
        conquerorSeasonScore: Math.max(0, Math.floor(currentConquerorSeasonScore)),
        conquerorSlotNumber: currentIsGuest ? 0 : currentConquerorSlotNumber,
        conquerorSeasonLabel: currentIsGuest ? '' : currentConquerorSeasonLabel,
        conquerorReachedAt: currentConquerorReachedAt,
        equippedTitleId: currentEquippedTitleId ?? '',
        isPublic: true,
        isGuest: currentIsGuest,
      });
    }

    return mapped;
  }, [
    entries,
    currentUserUid,
    currentPlayerName,
    currentPlayerFlag,
    currentIsGuest,
    currentMissionsCompleted,
    currentEndlessDistance,
    currentTotalScore,
    currentConquerorSeasonScore,
    currentConquerorSlotNumber,
    currentConquerorSeasonLabel,
    currentConquerorReachedAt,
    currentEquippedFrame,
    currentEquippedTitleId,
    season.seasonNumber,
  ]);

  // Mission & Endless sorted real players (ALL global Google + Guest players including 0-score players)
  // Ranking Order: Score descending -> if equal, player who played earlier stays above
  const rankedRows = useMemo(() => {
    if (tab === 'conqueror') return [];
    return [...mergedEntries].sort((a, b) => {
      if (tab === 'mission') {
        const diff = b.missionScore - a.missionScore;
        if (diff !== 0) return diff;
        const aTime = a.missionScore === 0 ? (a.createdAtMs || a.lastPlayed) : (a.lastPlayed || a.createdAtMs);
        const bTime = b.missionScore === 0 ? (b.createdAtMs || b.lastPlayed) : (b.lastPlayed || b.createdAtMs);
        return aTime - bTime || a.uid.localeCompare(b.uid);
      }
      const diff = b.endlessScore - a.endlessScore;
      if (diff !== 0) return diff;
      const aTime = a.endlessScore === 0 ? (a.createdAtMs || a.lastPlayed) : (a.lastPlayed || a.createdAtMs);
      const bTime = b.endlessScore === 0 ? (b.createdAtMs || b.lastPlayed) : (b.lastPlayed || b.createdAtMs);
      return aTime - bTime || a.uid.localeCompare(b.uid);
    });
  }, [mergedEntries, tab]);

  // Conqueror Leaderboard:
  // 1st, 2nd, 3rd = Authoritative Top 3 Conqueror Slot holders (Golden Frame + Crown + "TOP 3 CONQUEROR")
  // 4th, 5th, 6th+ = Other real players with >= 150,000 Score (ONLY "CONQUEROR" Rank, NO Frame / NO Title)
  const { conquerorRows, contenders } = useMemo(() => {
    const entryByUid = new Map<string, RealLeaderboardEntry>();
    for (const e of mergedEntries) {
      entryByUid.set(e.uid, e);
    }

    const top3Rows: ConquerorDisplayRow[] = [...seasonSlots]
      .sort((a, b) => a.slotNumber - b.slotNumber)
      .map((slot) => {
        const lbEntry = entryByUid.get(slot.uid);
        return {
          uid: slot.uid,
          name: lbEntry?.name || slot.name,
          flag: lbEntry?.flag || slot.flag,
          score: Math.max(slot.score, lbEntry?.conquerorSeasonScore ?? 0),
          isTop3: true,
          slotNumber: slot.slotNumber,
          rankNumber: slot.slotNumber,
          seasonLabel: slot.seasonLabel,
          equippedFrame: 'conqueror',
          equippedTitleId: lbEntry?.equippedTitleId || '',
        };
      });

    // 4th+ Conquerors: reached 150,000+ Score in current season, NOT in Top 3
    const otherConquerors = mergedEntries
      .filter((e) => !top3ByUid.has(e.uid) && e.conquerorSeasonScore >= CONQUEROR_MIN_SCORE)
      .sort((a, b) => {
        const aTime = a.conquerorReachedAt > 0 ? a.conquerorReachedAt : Number.MAX_SAFE_INTEGER;
        const bTime = b.conquerorReachedAt > 0 ? b.conquerorReachedAt : Number.MAX_SAFE_INTEGER;
        return aTime - bTime || b.conquerorSeasonScore - a.conquerorSeasonScore || a.name.localeCompare(b.name);
      });

    // Ensure 4th+ players ALWAYS start at #4 (even if e.g. slots are 3/3)
    const startRankForNonTop3 = Math.max(4, top3Rows.length + 1);
    const nonTop3Rows: ConquerorDisplayRow[] = otherConquerors.map((e, idx) => ({
      uid: e.uid,
      name: e.name,
      flag: e.flag,
      score: e.conquerorSeasonScore,
      isTop3: false,
      isGuest: Boolean(e.isGuest),
      slotNumber: 0,
      rankNumber: startRankForNonTop3 + idx,
      seasonLabel: '',
      // 4th+ Conquerors do NOT get Conqueror Golden Frame / Title
      equippedFrame: e.equippedFrame === 'conqueror' ? 'none' : e.equippedFrame,
      equippedTitleId: e.equippedTitleId || '',
    }));

    // Top real players currently chasing 150,000 Score (below 150,000)
    const chasing = mergedEntries
      .filter((e) => !top3ByUid.has(e.uid) && e.conquerorSeasonScore < CONQUEROR_MIN_SCORE && e.conquerorSeasonScore > 0)
      .sort((a, b) => b.conquerorSeasonScore - a.conquerorSeasonScore || a.name.localeCompare(b.name))
      .slice(0, 10);

    return {
      conquerorRows: [...top3Rows, ...nonTop3Rows],
      contenders: chasing,
    };
  }, [mergedEntries, seasonSlots, top3ByUid]);

  const myRankIndex = useMemo(() => {
    if (!currentUserUid) return -1;
    if (tab === 'conqueror') {
      const found = conquerorRows.find((r) => r.uid === currentUserUid);
      return found ? found.rankNumber - 1 : -1;
    }
    return rankedRows.findIndex((r) => r.uid === currentUserUid);
  }, [rankedRows, conquerorRows, tab, currentUserUid]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={() => {
        sound.playTap();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-amber-400/50 shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-amber-500/20 via-slate-950 to-slate-950 border-b border-amber-400/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h2
                id="leaderboard-title"
                className="font-display font-black text-2xl uppercase tracking-tight text-amber-300 leading-none"
              >
                LEADERBOARD
              </h2>
              <p className="text-[11px] font-bold text-slate-300 mt-0.5">
                {tab === 'conqueror'
                  ? `${season.label} Conqueror · Top 3 Limited (${slotStatus.used}/3 Full)`
                  : myRankIndex >= 0
                    ? `Your Rank: #${myRankIndex + 1} · ${rankedRows.length} Real Players`
                    : `${rankedRows.length} Real Players Connected`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            aria-label="Close Leaderboard"
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 TABS: MISSION | ENDLESS | CONQUEROR */}
        <div className="px-4 pt-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setTab('mission');
              }}
              className={`py-2 px-1.5 rounded-xl text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition ${
                tab === 'mission'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">MISSION</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setTab('endless');
              }}
              className={`py-2 px-1.5 rounded-xl text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition ${
                tab === 'endless'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">ENDLESS</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setTab('conqueror');
              }}
              className={`py-2 px-1.5 rounded-xl text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer transition ${
                tab === 'conqueror'
                  ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow'
                  : 'text-amber-300/80 hover:text-yellow-200'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">CONQUEROR</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-2 max-h-[56dvh] overflow-y-auto">
          {tab === 'conqueror' ? (
            <>
              {/* Conqueror Season Status Card */}
              <div className="rounded-2xl bg-gradient-to-b from-amber-950/60 to-slate-950 border border-amber-400/50 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-black">
                  <span className="text-yellow-200 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 fill-amber-400 text-yellow-200" />
                    150,000 SCORE · TOP 3 ONLY
                  </span>
                  <span className="text-amber-300 inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {season.label} · {season.daysRemaining}d Left
                  </span>
                </div>
                <div
                  className={`rounded-xl px-2.5 py-2 border text-[11px] font-black leading-snug flex items-start gap-1.5 ${
                    slotStatus.isFull
                      ? 'bg-rose-950/80 border-rose-400/60 text-rose-200'
                      : 'bg-amber-400/15 border-amber-300/50 text-amber-100'
                  }`}
                >
                  {slotStatus.isFull ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0 mt-0.5" />
                  )}
                  <span>{slotStatus.text}</span>
                </div>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs font-bold text-slate-400">
                  Loading Conqueror Leaderboard...
                </div>
              ) : errorMsg ? (
                <div className="py-6 px-4 text-center rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-300">
                  {errorMsg}
                </div>
              ) : (
                <>
                  {/* Top 3 Slots (Always show Slots 1, 2, 3 — filled winners or open slots) */}
                  {([1, 2, 3] as const).map((slotNum) => {
                    const winner = conquerorRows.find((r) => r.isTop3 && r.slotNumber === slotNum);
                    if (!winner) {
                      return (
                        <div
                          key={`open-slot-${slotNum}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-dashed border-amber-400/35 bg-slate-950/60"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-300 flex items-center justify-center text-xs font-black">
                              {formatOrdinalRank(slotNum)}
                            </div>
                            <div className="text-left">
                              <div className="text-xs font-black text-amber-200">
                                TOP 3 CONQUEROR SLOT #{slotNum} — OPEN
                              </div>
                              <div className="text-[10px] font-bold text-slate-400">
                                Reach 150,000 Score to win the Golden Frame + Title!
                              </div>
                            </div>
                          </div>
                          <Crown className="w-4 h-4 text-amber-400/40 shrink-0" />
                        </div>
                      );
                    }

                    const isMe = Boolean(currentUserUid && winner.uid === currentUserUid);
                    return (
                      <div
                        key={`top3-${winner.uid}`}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border-2 ${
                          isMe
                            ? 'bg-gradient-to-r from-amber-500/25 via-emerald-950/75 to-amber-500/20 border-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.38)]'
                            : 'bg-gradient-to-r from-amber-500/20 via-slate-950 to-amber-500/15 border-yellow-300/80 shadow-[0_0_14px_rgba(250,204,21,0.24)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 text-amber-950 flex items-center justify-center text-[11px] font-black shrink-0 shadow">
                            <Crown className="w-4 h-4 fill-amber-950" />
                          </div>

                          <ProfileFrameAvatar
                            photoUrl={isMe ? currentPhotoUrl : ''}
                            name={winner.name}
                            frameId="conqueror"
                            conquerorSeasonLabel={winner.seasonLabel}
                            size="xs"
                          />

                          <div className="text-left min-w-0">
                            <div className="text-xs sm:text-sm font-black truncate leading-tight flex items-center gap-1.5 text-yellow-100">
                              <span className="truncate">{winner.name}</span>
                              <span className="shrink-0">{winner.flag}</span>
                              {isMe && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
                                  YOU
                                </span>
                              )}
                            </div>
                            {winner.equippedTitleId && (
                              <div className="mt-0.5">
                                <TitleBadge titleId={winner.equippedTitleId} variant="leaderboard" />
                              </div>
                            )}
                            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gradient-to-r from-yellow-300 to-amber-400 text-amber-950 text-[9px] font-black uppercase tracking-wide">
                                <Crown className="w-2.5 h-2.5 fill-amber-950" />
                                TOP 3 CONQUEROR
                              </span>
                              <span className="text-[9.5px] font-extrabold text-amber-200/90">
                                {formatOrdinalRank(winner.slotNumber)} · {winner.seasonLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right ml-2 shrink-0">
                          <div className="font-display text-base sm:text-lg font-black tabular-nums leading-none text-yellow-300">
                            {winner.score.toLocaleString()}
                          </div>
                          <div className="text-[9px] font-bold uppercase text-amber-200/80 mt-0.5">
                            SCORE
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* 4th, 5th, 6th+ Conquerors (150,000+ Score — ONLY "CONQUEROR" Rank, NO Frame / NO Title) */}
                  {conquerorRows
                    .filter((r) => !r.isTop3)
                    .map((row) => {
                      const isMe = Boolean(currentUserUid && row.uid === currentUserUid);
                      return (
                        <div
                          key={`conq-non-top3-${row.uid}`}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border ${
                            isMe
                              ? 'bg-emerald-500/20 border-emerald-400'
                              : 'bg-slate-950/85 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center text-[11px] font-black shrink-0">
                              {formatOrdinalRank(row.rankNumber)}
                            </div>

                            {/* Strictly NO Conqueror Golden Frame on 4th+ players */}
                            <ProfileFrameAvatar
                              photoUrl={isMe ? currentPhotoUrl : ''}
                              name={row.name}
                              frameId={row.equippedFrame === 'conqueror' ? 'none' : row.equippedFrame}
                              size="xs"
                            />

                            <div className="text-left min-w-0">
                              <div className="text-xs sm:text-sm font-black truncate leading-tight flex items-center gap-1.5 text-white">
                                <span className="truncate">{row.name}</span>
                                <span className="shrink-0">{row.flag}</span>
                                {row.isGuest && (
                                  <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/60 text-sky-200 text-[9px] font-black uppercase shrink-0">
                                    Guest
                                  </span>
                                )}
                                {isMe && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
                                    YOU
                                  </span>
                                )}
                              </div>
                              {row.equippedTitleId && (
                                <div className="mt-0.5">
                                  <TitleBadge titleId={row.equippedTitleId} variant="leaderboard" />
                                </div>
                              )}
                              <div className="mt-0.5 flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200 text-[9px] font-black uppercase">
                                  CONQUEROR
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-400">
                                  {formatOrdinalRank(row.rankNumber)} · Rank Only (No Frame)
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right ml-2 shrink-0">
                            <div className="font-display text-base sm:text-lg font-black tabular-nums leading-none text-slate-200">
                              {row.score.toLocaleString()}
                            </div>
                            <div className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                              SCORE
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {/* Active Contenders Chasing 150,000 Score */}
                  {contenders.length > 0 && (
                    <div className="pt-2 space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                        Racing For 150,000 Score (Season {season.seasonNumber})
                      </div>
                      {contenders.map((player) => {
                        const isMe = Boolean(currentUserUid && player.uid === currentUserUid);
                        const hasPastConquerorFrame =
                          player.equippedFrame === 'conqueror' && Boolean(player.conquerorSeasonLabel);
                        return (
                          <div
                            key={`chase-${player.uid}`}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                              isMe
                                ? 'bg-emerald-500/15 border-emerald-400/70'
                                : 'bg-slate-950/65 border-slate-800/80'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ProfileFrameAvatar
                                photoUrl={isMe ? currentPhotoUrl : ''}
                                name={player.name}
                                frameId={
                                  player.equippedFrame === 'conqueror' && !hasPastConquerorFrame
                                    ? 'none'
                                    : player.equippedFrame
                                }
                                conquerorSeasonLabel={player.conquerorSeasonLabel}
                                size="xs"
                              />
                              <div className="text-left min-w-0">
                                <div className="text-xs font-black truncate text-slate-100 flex items-center gap-1">
                                  <span className="truncate">{player.name}</span>
                                  <span>{player.flag}</span>
                                  {player.isGuest && (
                                    <span className="px-1 py-0.5 rounded bg-sky-500/25 border border-sky-400/60 text-sky-200 text-[8.5px] font-black uppercase shrink-0">
                                      Guest
                                    </span>
                                  )}
                                  {isMe && (
                                    <span className="px-1 py-0.5 rounded bg-emerald-400 text-slate-950 text-[8.5px] font-black">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                {player.equippedTitleId && (
                                  <div className="mt-0.5">
                                    <TitleBadge titleId={player.equippedTitleId} variant="leaderboard" />
                                  </div>
                                )}
                                <div className="text-[9.5px] font-bold text-slate-400">
                                  {(CONQUEROR_MIN_SCORE - player.conquerorSeasonScore).toLocaleString()} Score Remaining
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <div className="font-display text-sm font-black tabular-nums text-amber-300">
                                {player.conquerorSeasonScore.toLocaleString()}
                              </div>
                              <div className="text-[8.5px] font-bold text-slate-400">/ 150,000</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          ) : loading ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              Loading Real Players...
            </div>
          ) : errorMsg ? (
            <div className="py-8 px-4 text-center rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-300">
              {errorMsg}
            </div>
          ) : rankedRows.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-xs font-bold text-slate-300">
              No players yet
            </div>
          ) : (
            rankedRows.map((row, idx) => {
              const rankNum = idx + 1;
              const isMe = Boolean(currentUserUid && row.uid === currentUserUid);
              const top3Slot = top3ByUid.get(row.uid) ?? null;
              const isTop3Conqueror = Boolean(top3Slot);
              const isRegularConqueror =
                !isTop3Conqueror && row.conquerorSeasonScore >= CONQUEROR_MIN_SCORE;
              const hasPermanentPastConqueror =
                !isTop3Conqueror && Boolean(row.conquerorSeasonLabel);

              // Only Top 3 Conquerors (or past Season Top 3 winners) can display the Golden Conqueror Frame
              const displayFrame: ProfileFrameId = isTop3Conqueror
                ? 'conqueror'
                : row.equippedFrame === 'conqueror' && !hasPermanentPastConqueror
                  ? 'none'
                  : row.equippedFrame;

              // Top 3 Glow Hierarchy (1st Golden > 2nd Yellow > 3rd Green) for Mission & Endless tabs
              const rowGlowClass =
                rankNum === 1
                  ? 'bg-gradient-to-r from-amber-500/25 via-slate-950 to-yellow-500/20 border-2 border-amber-300 shadow-[0_0_26px_rgba(251,191,36,0.75),0_0_10px_rgba(253,224,71,0.65)]'
                  : rankNum === 2
                    ? 'bg-gradient-to-r from-yellow-400/15 via-slate-950 to-yellow-400/10 border border-yellow-300/80 shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                    : rankNum === 3
                      ? 'bg-gradient-to-r from-emerald-400/12 via-slate-950 to-green-400/10 border border-emerald-300/65 shadow-[0_0_10px_rgba(74,222,128,0.28)]'
                      : isMe
                        ? 'bg-emerald-500/20 border border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.22)]'
                        : 'bg-slate-950/80 border border-slate-800';

              const tabScore = tab === 'mission' ? row.missionScore : row.endlessScore;

              return (
                <div
                  key={`${tab}-${row.uid}`}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-2xl ${rowGlowClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        rankNum === 1
                          ? 'bg-amber-400 text-amber-950'
                          : rankNum === 2
                            ? 'bg-slate-300 text-slate-900'
                            : rankNum === 3
                              ? 'bg-orange-400 text-orange-950'
                              : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {rankNum === 1 ? (
                        <Crown className="w-4 h-4 fill-amber-950" />
                      ) : rankNum <= 3 ? (
                        <Medal className="w-4 h-4" />
                      ) : (
                        `#${rankNum}`
                      )}
                    </div>

                    <ProfileFrameAvatar
                      photoUrl={isMe ? currentPhotoUrl : ''}
                      name={row.name}
                      frameId={displayFrame}
                      conquerorSeasonLabel={
                        top3Slot?.seasonLabel || row.conquerorSeasonLabel || undefined
                      }
                      size="xs"
                    />

                    <div className="text-left min-w-0">
                      <div
                        className={`text-xs sm:text-sm font-black truncate leading-tight flex items-center gap-1.5 ${
                          isMe ? 'text-emerald-300' : 'text-white'
                        }`}
                      >
                        <span className="truncate">{row.name}</span>
                        <span className="shrink-0">{row.flag}</span>
                        {row.isGuest && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/60 text-sky-200 text-[9px] font-black uppercase shrink-0">
                            Guest
                          </span>
                        )}
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
                            YOU
                          </span>
                        )}
                      </div>
                      {row.equippedTitleId && (
                        <div className="mt-0.5">
                          <TitleBadge titleId={row.equippedTitleId} variant="leaderboard" />
                        </div>
                      )}
                      <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-slate-400">
                          Rank #{rankNum}
                        </span>
                        {isTop3Conqueror && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-gradient-to-r from-yellow-300 to-amber-400 text-amber-950 text-[8.5px] font-black uppercase">
                            <Crown className="w-2.5 h-2.5 fill-amber-950" />
                            TOP 3 CONQUEROR
                          </span>
                        )}
                        {!isTop3Conqueror && hasPermanentPastConqueror && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-300/60 text-amber-200 text-[8.5px] font-black uppercase">
                            <Crown className="w-2.5 h-2.5" />
                            {row.conquerorSeasonLabel}
                          </span>
                        )}
                        {isRegularConqueror && !hasPermanentPastConqueror && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-600 text-slate-200 text-[8.5px] font-black uppercase">
                            CONQUEROR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right ml-2 shrink-0">
                    <div
                      className={`font-display text-base sm:text-lg font-black tabular-nums leading-none ${
                        tab === 'mission' ? 'text-amber-300' : 'text-cyan-300'
                      }`}
                    >
                      {tabScore.toLocaleString()}
                    </div>
                    <div className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                      SCORE
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pinned highlight for current logged-in player if outside Top 10 (Mission & Endless tabs) */}
        {tab !== 'conqueror' && myRankIndex >= 10 && rankedRows[myRankIndex] && (
          <div className="px-4 pt-1 pb-1.5">
            <div className="flex items-center justify-between px-3 py-2 rounded-2xl border border-emerald-400 bg-emerald-500/20 shadow-[0_0_14px_rgba(16,185,129,0.22)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center text-xs font-black shrink-0">
                  #{myRankIndex + 1}
                </div>
                <div className="text-left min-w-0">
                  <div className="text-xs font-black truncate text-emerald-200 flex items-center gap-1.5">
                    <span className="truncate">{rankedRows[myRankIndex].name}</span>
                    <span className="shrink-0">{rankedRows[myRankIndex].flag}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
                      YOU
                    </span>
                  </div>
                  <div className="text-[10px] font-bold text-emerald-200/80">
                    Your Rank #{myRankIndex + 1}
                  </div>
                </div>
              </div>
              <div className="text-right ml-2 shrink-0">
                <div
                  className={`font-display text-base font-black tabular-nums leading-none ${
                    tab === 'mission' ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                >
                  {(tab === 'mission'
                    ? rankedRows[myRankIndex].missionScore
                    : rankedRows[myRankIndex].endlessScore
                  ).toLocaleString()}
                </div>
                <div className="text-[9px] font-bold uppercase text-emerald-200/80 mt-0.5">
                  SCORE
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-4 pb-4 pt-1">
          {(!currentUserUid || currentIsGuest) && (
            <p className="mb-2.5 text-center text-[11px] font-bold text-amber-300/90">
              {currentIsGuest
                ? 'Guest rank synced globally · Login with Google to backup your full account.'
                : 'Login with Google or Guest to join the Global Leaderboard.'}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="btn-3d-yellow w-full min-h-[46px] rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-950 font-extrabold text-base cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
