// Real-Time Firebase Add Friend System (Zero Local Friends, Zero Fake Friends, Two-Way Sync)
import {
  Timestamp,
  Unsubscribe,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ProfileFrameId, normalizeProfileFrameId } from './rank';

export interface RiderProfileDoc {
  uid: string;
  inviteCode: string;
  name: string;
  flag: string;
  photoUrl: string;
  level: number;
  rankName: string;
  equippedFrame: ProfileFrameId;
  bikeName: string;
  isOnline: boolean;
  lastSeenMs: number;
}

export interface FriendListItem extends RiderProfileDoc {
  friendshipId: string;
  isOnlineNow: boolean;
}

export interface IncomingRaceInvite {
  id: string;
  fromUid: string;
  fromName: string;
  fromBikeName: string;
  toUid: string;
  toName: string;
  friendshipId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
}

export interface SyncRiderProfileInput {
  uid: string;
  name: string;
  flag: string;
  photoUrl: string;
  level: number;
  rankName: string;
  equippedFrame: ProfileFrameId;
  bikeName: string;
}

const ONLINE_FRESHNESS_MS = 3 * 60 * 1000; // 3 minutes window for real live presence
const INVITE_CODE_REGEX = /^[A-Z0-9-]{6,20}$/;

function clampStr(val: string | null | undefined, maxLen: number, fallback: string): string {
  const clean = (val ?? '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : fallback;
}

function clampOptionalStr(val: string | null | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampLevel(lvl: number): number {
  if (!Number.isFinite(lvl)) return 1;
  return Math.max(1, Math.min(99, Math.floor(lvl)));
}

function isVerifiedAuthUser(uid: string): boolean {
  const user = auth?.currentUser;
  if (!user || user.uid !== uid) return false;
  const isOAuth = user.providerData.some(
    (p) => p.providerId === 'google.com' || p.providerId === 'facebook.com'
  );
  return user.emailVerified === true || isOAuth;
}

function hashUidToThreeDigits(uid: string, attempt = 0): number {
  let hash = 2166136261 ^ (attempt * 2654435761);
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (Math.abs(hash) % 900) + 100; // 100..999
}

export function generateCandidateInviteCode(name: string, uid: string, attempt = 0): string {
  const cleanedName = (name || 'RIDER')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  const prefix = (cleanedName || 'RIDR').padEnd(4, 'X');
  const num = hashUidToThreeDigits(uid, attempt);
  return `KHI-${prefix}-${num}`;
}

export function normalizeInviteCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function getCanonicalFriendshipId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `${first}__${second}`;
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof (ts as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

/**
 * Ensures the authenticated Firebase player has a permanent unique invite code in /inviteCodes/{code}
 * and syncs their non-PII /riderProfiles/{uid} card + Online status in Firestore.
 */
export async function ensureAndSyncRiderProfile(
  input: SyncRiderProfileInput
): Promise<string | null> {
  if (!db || !isVerifiedAuthUser(input.uid)) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  const profileRef = doc(db, 'riderProfiles', input.uid);
  const profilePath = `riderProfiles/${input.uid}`;

  const safeName = clampStr(input.name, 40, 'Karachi Rider');
  const safeFlag = clampStr(input.flag, 16, '🇵🇰');
  const safePhotoUrl = clampOptionalStr(input.photoUrl, 500);
  const safeLevel = clampLevel(input.level);
  const safeRankName = clampStr(input.rankName, 40, 'Rookie Rider');
  const safeFrame = normalizeProfileFrameId(input.equippedFrame);
  const safeBikeName = clampStr(input.bikeName, 40, 'FZN TURBO');

  try {
    const existingSnap = await getDoc(profileRef);

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<RiderProfileDoc>;
      const permanentCode =
        typeof existingData.inviteCode === 'string' && INVITE_CODE_REGEX.test(existingData.inviteCode)
          ? existingData.inviteCode
          : generateCandidateInviteCode(safeName, input.uid, 0);

      await updateDoc(profileRef, {
        name: safeName,
        flag: safeFlag,
        photoUrl: safePhotoUrl,
        level: safeLevel,
        rankName: safeRankName,
        equippedFrame: safeFrame,
        bikeName: safeBikeName,
        isOnline: true,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Ensure reverse lookup document exists for their permanent code
      const codeRef = doc(db, 'inviteCodes', permanentCode);
      const codeSnap = await getDoc(codeRef);
      if (!codeSnap.exists()) {
        await setDoc(codeRef, {
          code: permanentCode,
          uid: input.uid,
          createdAt: serverTimestamp(),
        });
      }

      return permanentCode;
    }

    // First-time registration: claim a unique invite code in /inviteCodes/{code}
    let claimedCode: string | null = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = generateCandidateInviteCode(safeName, input.uid, attempt);
      const codeRef = doc(db, 'inviteCodes', candidate);
      const codeSnap = await getDoc(codeRef);
      if (!codeSnap.exists()) {
        await setDoc(codeRef, {
          code: candidate,
          uid: input.uid,
          createdAt: serverTimestamp(),
        });
        claimedCode = candidate;
        break;
      }
      if ((codeSnap.data() as { uid?: string })?.uid === input.uid) {
        claimedCode = candidate;
        break;
      }
    }

    if (!claimedCode) return null;

    await setDoc(profileRef, {
      uid: input.uid,
      inviteCode: claimedCode,
      name: safeName,
      flag: safeFlag,
      photoUrl: safePhotoUrl,
      level: safeLevel,
      rankName: safeRankName,
      equippedFrame: safeFrame,
      bikeName: safeBikeName,
      isOnline: true,
      lastSeenAt: serverTimestamp(),
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return claimedCode;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('offline') || msg.includes('network')) return null;
    try {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    } catch {
      // Logged structurally; do not crash active gameplay
    }
    return null;
  }
}

/** Updates only Online/Offline presence + lastSeenAt heartbeat on /riderProfiles/{uid} */
export async function setRiderPresence(uid: string, isOnline: boolean): Promise<void> {
  if (!db || !isVerifiedAuthUser(uid)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const profileRef = doc(db, 'riderProfiles', uid);
  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) return;
    await updateDoc(profileRef, {
      isOnline,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Presence update failure is non-fatal
  }
}

export interface AddFriendResult {
  ok: boolean;
  message: string;
  addedFriendName?: string;
}

/**
 * Adds a real friend mutually in Firebase using their Invite Code (e.g. KHI-HARI-609).
 * Both players immediately see each other in their Friends List via /friendships/{uidA__uidB}.
 */
export async function addFriendByInviteCode(
  myProfile: SyncRiderProfileInput,
  rawCode: string
): Promise<AddFriendResult> {
  const normalizedCode = normalizeInviteCodeInput(rawCode);

  if (!normalizedCode || !INVITE_CODE_REGEX.test(normalizedCode)) {
    return { ok: false, message: 'Invalid code! Please check and try again.' };
  }

  if (!db || !isVerifiedAuthUser(myProfile.uid)) {
    return { ok: false, message: 'Please login with Google or Facebook first.' };
  }

  // Ensure our own /riderProfiles/{myUid} exists first so Firestore rules verify both riders
  const myCode = await ensureAndSyncRiderProfile(myProfile);
  if (myCode && normalizedCode === myCode) {
    return { ok: false, message: 'You cannot enter your own code!' };
  }

  try {
    const codeRef = doc(db, 'inviteCodes', normalizedCode);
    const codeSnap = await getDoc(codeRef);

    if (!codeSnap.exists()) {
      return { ok: false, message: 'Invalid code! Please check and try again.' };
    }

    const codeData = codeSnap.data() as { uid?: string };
    const targetUid = typeof codeData?.uid === 'string' ? codeData.uid : '';
    if (!targetUid) {
      return { ok: false, message: 'Invalid code! Please check and try again.' };
    }

    if (targetUid === myProfile.uid) {
      return { ok: false, message: 'You cannot enter your own code!' };
    }

    const sortedUsers = [myProfile.uid, targetUid].sort();
    const friendshipId = `${sortedUsers[0]}__${sortedUsers[1]}`;
    const friendshipRef = doc(db, 'friendships', friendshipId);

    const existingFriendship = await getDoc(friendshipRef);
    if (existingFriendship.exists()) {
      return { ok: false, message: 'This player is already your friend!' };
    }

    // Verify target rider profile exists before writing friendship
    const targetProfileSnap = await getDoc(doc(db, 'riderProfiles', targetUid));
    if (!targetProfileSnap.exists()) {
      return { ok: false, message: 'Invalid code! Please check and try again.' };
    }
    const targetData = targetProfileSnap.data() as Partial<RiderProfileDoc>;
    const targetName = clampStr(targetData.name, 40, 'Karachi Rider');

    await setDoc(friendshipRef, {
      users: sortedUsers,
      addedBy: myProfile.uid,
      createdAt: serverTimestamp(),
    });

    return {
      ok: true,
      addedFriendName: targetName,
      message: `${targetName} has been added to your Friends List!`,
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, 'friendships');
    } catch {
      // Logged structurally
    }
    return { ok: false, message: 'Could not add friend. Check your internet and try again.' };
  }
}

/**
 * Live-subscribes to ALL real mutual friendships for `myUid` in Firestore (/friendships)
 * and live-subscribes to each friend's /riderProfiles/{friendUid} for live Online/Offline,
 * Level, Rank, Photo, Frame, and Bike Name updates. Zero fake friends!
 */
export function subscribeMyFriends(
  myUid: string,
  onFriends: (friends: FriendListItem[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (!db || !myUid) {
    onFriends([]);
    return () => {};
  }

  const firestore = db;

  const friendshipsQuery = query(
    collection(firestore, 'friendships'),
    where('users', 'array-contains', myUid),
    limit(100)
  );

  const profileUnsubs = new Map<string, Unsubscribe>();
  const friendProfiles = new Map<string, FriendListItem>();
  let activeFriendMap = new Map<string, string>(); // friendUid -> friendshipId

  const emitSorted = () => {
    const now = Date.now();
    const list: FriendListItem[] = [];
    for (const [fUid, item] of friendProfiles.entries()) {
      if (!activeFriendMap.has(fUid)) continue;
      const freshOnline = item.isOnline && now - item.lastSeenMs <= ONLINE_FRESHNESS_MS;
      list.push({
        ...item,
        isOnlineNow: freshOnline,
      });
    }
    list.sort((a, b) => {
      if (a.isOnlineNow !== b.isOnlineNow) return a.isOnlineNow ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    onFriends(list);
  };

  // Periodically refresh online/offline freshness badge even without new snapshots
  const freshnessTimer = window.setInterval(emitSorted, 30000);

  const unsubFriendships = onSnapshot(
    friendshipsQuery,
    (snapshot) => {
      const nextFriendMap = new Map<string, string>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as { users?: unknown };
        if (!Array.isArray(data?.users)) return;
        const otherUid = data.users.find((u) => typeof u === 'string' && u !== myUid);
        if (typeof otherUid === 'string') {
          nextFriendMap.set(otherUid, docSnap.id);
        }
      });

      activeFriendMap = nextFriendMap;

      // Clean up profile listeners for any removed friendships
      for (const [fUid, unsub] of profileUnsubs.entries()) {
        if (!nextFriendMap.has(fUid)) {
          unsub();
          profileUnsubs.delete(fUid);
          friendProfiles.delete(fUid);
        }
      }

      // Attach live profile listeners for newly added friends
      for (const [fUid, friendshipId] of nextFriendMap.entries()) {
        if (profileUnsubs.has(fUid)) continue;
        const pRef = doc(firestore, 'riderProfiles', fUid);
        const unsubProfile = onSnapshot(
          pRef,
          (pSnap) => {
            if (!pSnap.exists()) return;
            const d = pSnap.data() as Record<string, unknown>;
            const lastSeenMs = timestampToMs(d.lastSeenAt) || timestampToMs(d.updatedAt);
            const isOnline = d.isOnline === true;
            const now = Date.now();
            friendProfiles.set(fUid, {
              uid: fUid,
              friendshipId,
              inviteCode: typeof d.inviteCode === 'string' ? d.inviteCode : '',
              name: clampStr(typeof d.name === 'string' ? d.name : '', 40, 'Karachi Rider'),
              flag: clampStr(typeof d.flag === 'string' ? d.flag : '', 16, '🇵🇰'),
              photoUrl: clampOptionalStr(typeof d.photoUrl === 'string' ? d.photoUrl : '', 500),
              level: clampLevel(typeof d.level === 'number' ? d.level : 1),
              rankName: clampStr(typeof d.rankName === 'string' ? d.rankName : '', 40, 'Rookie Rider'),
              equippedFrame: normalizeProfileFrameId(
                typeof d.equippedFrame === 'string' ? d.equippedFrame : 'none'
              ),
              bikeName: clampStr(typeof d.bikeName === 'string' ? d.bikeName : '', 40, 'FZN TURBO'),
              isOnline,
              lastSeenMs,
              isOnlineNow: isOnline && now - lastSeenMs <= ONLINE_FRESHNESS_MS,
            });
            emitSorted();
          },
          () => {
            // Ignore transient profile read errors
          }
        );
        profileUnsubs.set(fUid, unsubProfile);
      }

      emitSorted();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'friendships');
      } catch {
        // Logged structurally
      }
      onError?.('Could not load friends list. Check your internet.');
    }
  );

  return () => {
    window.clearInterval(freshnessTimer);
    unsubFriendships();
    for (const unsub of profileUnsubs.values()) {
      unsub();
    }
    profileUnsubs.clear();
  };
}

/** Sends a real Race Invite in Firestore (/raceInvites) to a mutual friend */
export async function sendFriendRaceInvite(input: {
  fromUid: string;
  fromName: string;
  fromBikeName: string;
  toUid: string;
  toName: string;
}): Promise<{ ok: boolean; message: string }> {
  if (!db || !isVerifiedAuthUser(input.fromUid)) {
    return { ok: false, message: 'Please login first.' };
  }
  if (input.fromUid === input.toUid) {
    return { ok: false, message: 'You cannot send an invite to yourself.' };
  }

  const friendshipId = getCanonicalFriendshipId(input.fromUid, input.toUid);
  const inviteId = `race_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    await setDoc(doc(db, 'raceInvites', inviteId), {
      fromUid: input.fromUid,
      fromName: clampStr(input.fromName, 40, 'Karachi Rider'),
      fromBikeName: clampStr(input.fromBikeName, 40, 'FZN TURBO'),
      toUid: input.toUid,
      toName: clampStr(input.toName, 40, 'Friend'),
      friendshipId,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, message: `Race invite sent to ${input.toName}! 🏁` };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `raceInvites/${inviteId}`);
    } catch {
      // Logged structurally
    }
    return { ok: false, message: 'Could not send race invite. Please try again.' };
  }
}

/** Subscribes live to pending incoming Race Invites sent by friends */
export function subscribeIncomingRaceInvites(
  myUid: string,
  onInvites: (invites: IncomingRaceInvite[]) => void
): Unsubscribe {
  if (!db || !myUid) {
    onInvites([]);
    return () => {};
  }

  const invitesQuery = query(
    collection(db, 'raceInvites'),
    where('toUid', '==', myUid),
    limit(20)
  );

  return onSnapshot(
    invitesQuery,
    (snapshot) => {
      const cutoffMs = Date.now() - 30 * 60 * 1000; // Last 30 minutes
      const pending: IncomingRaceInvite[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (d.status !== 'pending') return;
        const createdAtMs = timestampToMs(d.createdAt) || Date.now();
        if (createdAtMs < cutoffMs) return;
        pending.push({
          id: docSnap.id,
          fromUid: typeof d.fromUid === 'string' ? d.fromUid : '',
          fromName: clampStr(typeof d.fromName === 'string' ? d.fromName : '', 40, 'Friend'),
          fromBikeName: clampStr(
            typeof d.fromBikeName === 'string' ? d.fromBikeName : '',
            40,
            'FZN TURBO'
          ),
          toUid: myUid,
          toName: clampStr(typeof d.toName === 'string' ? d.toName : '', 40, 'Rider'),
          friendshipId: typeof d.friendshipId === 'string' ? d.friendshipId : '',
          status: 'pending',
          createdAtMs,
        });
      });
      pending.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onInvites(pending);
    },
    () => {
      onInvites([]);
    }
  );
}

/** Recipient accepts or declines an incoming Race Invite in Firestore */
export async function respondToRaceInvite(
  inviteId: string,
  status: 'accepted' | 'declined'
): Promise<boolean> {
  if (!db || !auth?.currentUser) return false;
  try {
    await updateDoc(doc(db, 'raceInvites', inviteId), {
      status,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `raceInvites/${inviteId}`);
    } catch {
      // Logged structurally
    }
    return false;
  }
}
