// Real-Time Atomic Top-3 Conqueror Season Slots Service (Firestore /conquerorSlots/{season-N__slot-1|2|3})
import {
  Timestamp,
  Unsubscribe,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { CONQUEROR_MIN_SCORE, CONQUEROR_TOP_SLOTS_LIMIT } from './rank';

export interface ConquerorSlotRecord {
  slotId: string;
  seasonNumber: number;
  seasonLabel: string; // e.g. "Season 1 Conqueror"
  slotNumber: 1 | 2 | 3;
  uid: string;
  name: string;
  flag: string;
  score: number;
  claimedAtMs: number;
  isPublic: boolean;
}

export interface ClaimConquerorSlotResult {
  claimed: boolean;
  alreadyOwned?: boolean;
  slotsFull?: boolean;
  offline?: boolean;
  slotNumber: 0 | 1 | 2 | 3;
  seasonLabel: string;
  usedSlots: number;
}

export function buildConquerorSlotDocId(seasonNumber: number, slotNumber: 1 | 2 | 3): string {
  const s = Math.max(1, Math.min(999, Math.floor(seasonNumber)));
  return `season-${s}__slot-${slotNumber}`;
}

function clampName(name: string): string {
  const clean = (name || '').trim().slice(0, 40);
  return clean.length > 0 ? clean : 'Karachi Rider';
}

function clampFlag(flag: string): string {
  const clean = (flag || '').trim().slice(0, 16);
  return clean.length > 0 ? clean : '🇵🇰';
}

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  return Date.now();
}

/**
 * Real-time subscription to the Top 3 Conqueror Slots for the specified 30-day season.
 * Guaranteed strictly real players from Firestore (0 fake/demo slots).
 */
export function subscribeConquerorSeasonSlots(
  seasonNumber: number,
  onData: (slots: ConquerorSlotRecord[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const safeSeason = Math.max(1, Math.min(999, Math.floor(seasonNumber)));
  const q = query(
    collection(db, 'conquerorSlots'),
    where('seasonNumber', '==', safeSeason),
    where('isPublic', '==', true),
    limit(CONQUEROR_TOP_SLOTS_LIMIT)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ConquerorSlotRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (!d || d.isPublic !== true || typeof d.uid !== 'string') return;
        const rawSlot = Number(d.slotNumber);
        if (rawSlot !== 1 && rawSlot !== 2 && rawSlot !== 3) return;
        list.push({
          slotId: typeof d.slotId === 'string' ? d.slotId : docSnap.id,
          seasonNumber: Number(d.seasonNumber) || safeSeason,
          seasonLabel:
            typeof d.seasonLabel === 'string' && d.seasonLabel.trim().length > 0
              ? d.seasonLabel.trim().slice(0, 40)
              : `Season ${safeSeason} Conqueror`,
          slotNumber: rawSlot,
          uid: d.uid,
          name: clampName(typeof d.name === 'string' ? d.name : 'Karachi Rider'),
          flag: clampFlag(typeof d.flag === 'string' ? d.flag : '🇵🇰'),
          score: Math.max(CONQUEROR_MIN_SCORE, Math.floor(Number(d.score) || CONQUEROR_MIN_SCORE)),
          claimedAtMs: toMillis(d.claimedAt),
          isPublic: true,
        });
      });
      list.sort((a, b) => a.slotNumber - b.slotNumber);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'conquerorSlots');
      } catch {
        // Logged structurally
      }
      onError?.('Could not load Top 3 Conqueror slots.');
    }
  );
}

/**
 * Atomically claims the next available Top 3 Conqueror slot (1, 2, or 3) for the current 30-day Season.
 * Once 3 players claim the slots, any 4th+ player cleanly gets `{ claimed: false, slotsFull: true }`.
 */
export async function claimConquerorSeasonSlot(input: {
  uid: string;
  name: string;
  flag: string;
  score: number;
  seasonNumber: number;
}): Promise<ClaimConquerorSlotResult> {
  const safeSeason = Math.max(1, Math.min(999, Math.floor(input.seasonNumber)));
  const seasonLabel = `Season ${safeSeason} Conqueror`;

  if (input.score < CONQUEROR_MIN_SCORE) {
    return {
      claimed: false,
      slotNumber: 0,
      seasonLabel: '',
      usedSlots: 0,
    };
  }

  if (!db || !auth?.currentUser || auth.currentUser.uid !== input.uid) {
    return {
      claimed: false,
      offline: true,
      slotNumber: 0,
      seasonLabel: '',
      usedSlots: 0,
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      claimed: false,
      offline: true,
      slotNumber: 0,
      seasonLabel: '',
      usedSlots: 0,
    };
  }

  const isOAuth = auth.currentUser.providerData.some(
    (p) => p.providerId === 'google.com' || p.providerId === 'facebook.com'
  );
  if (!auth.currentUser.emailVerified && !isOAuth) {
    return {
      claimed: false,
      slotNumber: 0,
      seasonLabel: '',
      usedSlots: 0,
    };
  }

  const firestore = db;
  const slotNums: (1 | 2 | 3)[] = [1, 2, 3];
  const slotRefs = slotNums.map((n) => ({
    slotNumber: n,
    slotId: buildConquerorSlotDocId(safeSeason, n),
    ref: doc(firestore, 'conquerorSlots', buildConquerorSlotDocId(safeSeason, n)),
  }));

  try {
    return await runTransaction(firestore, async (tx) => {
      const snaps = await Promise.all(slotRefs.map((s) => tx.get(s.ref)));

      let usedCount = 0;
      let existingOwnSlot: 0 | 1 | 2 | 3 = 0;
      let firstOpenIdx = -1;

      for (let i = 0; i < snaps.length; i++) {
        const snap = snaps[i];
        if (snap.exists()) {
          usedCount += 1;
          const data = snap.data() as { uid?: string };
          if (data?.uid === input.uid) {
            existingOwnSlot = slotRefs[i].slotNumber;
          }
        } else if (firstOpenIdx === -1) {
          firstOpenIdx = i;
        }
      }

      if (existingOwnSlot > 0) {
        return {
          claimed: true,
          alreadyOwned: true,
          slotNumber: existingOwnSlot,
          seasonLabel,
          usedSlots: usedCount,
        };
      }

      if (firstOpenIdx === -1) {
        return {
          claimed: false,
          slotsFull: true,
          slotNumber: 0,
          seasonLabel: '',
          usedSlots: CONQUEROR_TOP_SLOTS_LIMIT,
        };
      }

      const target = slotRefs[firstOpenIdx];
      const safeScore = Math.max(
        CONQUEROR_MIN_SCORE,
        Math.min(1000000000, Math.floor(input.score))
      );

      tx.set(target.ref, {
        slotId: target.slotId,
        seasonNumber: safeSeason,
        seasonLabel,
        slotNumber: target.slotNumber,
        uid: input.uid,
        name: clampName(input.name),
        flag: clampFlag(input.flag),
        score: safeScore,
        isPublic: true,
        claimedAt: serverTimestamp(),
      });

      return {
        claimed: true,
        slotNumber: target.slotNumber,
        seasonLabel,
        usedSlots: usedCount + 1,
      };
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('network') || msg.includes('unavailable')) {
      return {
        claimed: false,
        offline: true,
        slotNumber: 0,
        seasonLabel: '',
        usedSlots: 0,
      };
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, `conquerorSlots/season-${safeSeason}`);
    } catch {
      // Logged structurally
    }
    return {
      claimed: false,
      slotNumber: 0,
      seasonLabel: '',
      usedSlots: 0,
    };
  }
}
