// Developer-Only Hidden Admin Reset Utility
// Strictly gated by Firebase Auth verified email (enforced in Firestore Security Rules) + salted SHA-256 passcode check.
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { generateCandidateInviteCode } from './friends';
import { clearLeaderboardCache } from './leaderboard';

export const ADMIN_EMAIL = 'ballp6248@gmail.com';

const ADMIN_PASSCODE_SALT = 'kbr-admin-reset-v1:';
// Precomputed SHA-256 hex digest of `${ADMIN_PASSCODE_SALT}<passcode>` (never stored in plaintext)
const ADMIN_PASSCODE_SHA256 =
  '797de611081465f54aa7c5a3c4e4203b0081f5b80fc2239914ab5d9bc0d780dd';

/**
 * Returns true ONLY when the active authenticated Firebase user matches the developer Admin Email.
 * Guests and all other Google accounts always return false.
 */
export function isDeveloperAdmin(profileMode?: string, profileEmail?: string | null): boolean {
  if (profileMode !== 'firebase') return false;
  const authEmail = (auth?.currentUser?.email || '').trim().toLowerCase();
  const stateEmail = (profileEmail || '').trim().toLowerCase();
  return authEmail === ADMIN_EMAIL && stateEmail === ADMIN_EMAIL;
}

// Pure-JS SHA-256 fallback in case window.crypto.subtle is unavailable in a non-secure context
function sha256FallbackHex(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let msg = ascii + '\x80';
  while ((msg.length % 64) - 56) msg += '\x00';
  for (let i = 0; i < msg.length; i++) {
    const j = msg.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Verifies the entered Admin Reset Password via salted SHA-256 without storing plaintext password. */
export async function verifyAdminResetPassword(enteredPassword: string): Promise<boolean> {
  const clean = enteredPassword.trim();
  if (!clean) return false;
  const payload = `${ADMIN_PASSCODE_SALT}${clean}`;
  let hexDigest = '';
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(payload);
      const buf = await window.crypto.subtle.digest('SHA-256', encoded);
      hexDigest = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } else {
      hexDigest = sha256FallbackHex(payload);
    }
  } catch {
    hexDigest = sha256FallbackHex(payload);
  }
  return timingSafeHexEqual(hexDigest, ADMIN_PASSCODE_SHA256);
}

const PLAYER_DATA_COLLECTIONS = [
  'weeklyTournaments',
  'leaderboard',
  'conquerorSlots',
  'users',
  'players',
  'riderProfiles',
  'inviteCodes',
  'friendships',
  'raceInvites',
] as const;

async function deleteAllDocsInCollection(collectionName: string): Promise<number> {
  if (!db) return 0;
  const colRef = collection(db, collectionName);
  const snap = await getDocs(colRef);
  if (snap.empty) return 0;

  let deleted = 0;
  const docs = snap.docs;
  const CHUNK_SIZE = 400;
  for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
    const chunk = docs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const d of chunk) {
      batch.delete(d.ref);
    }
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}

export interface AdminResetResult {
  totalDeleted: number;
  byCollection: Record<string, number>;
}

/**
 * Deletes all test player accounts, Weekly Tournament scores, Leaderboard scores,
 * Conqueror slots, Friends records, and local Guest caches.
 * Enforced server-side by Firestore Security Rules `isAdmin()` (ballp6248@gmail.com + email_verified).
 */
export async function executeDeveloperAdminReset(): Promise<AdminResetResult> {
  if (!db || !auth?.currentUser) {
    throw new Error('Admin Firebase session is not active.');
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    throw new Error('Unauthorized: Developer Admin account required.');
  }

  const byCollection: Record<string, number> = {};
  let totalDeleted = 0;

  for (const colName of PLAYER_DATA_COLLECTIONS) {
    try {
      const count = await deleteAllDocsInCollection(colName);
      byCollection[colName] = count;
      totalDeleted += count;
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, colName);
      } catch {
        // Logged structurally
      }
      const code = (error as { code?: string })?.code || 'unknown';
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`Admin Reset failed on ${colName} (${code}): ${msg}`);
    }
  }

  // Clear in-memory leaderboard cache & local Guest/test storage (never touching audio settings or game design)
  clearLeaderboardCache();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const keysToClear = [
        'kbr_guest_save_v1',
        'kbr_guest_id_v1',
        'karachi_bike_highscore_v1',
        'karachi_bike_best_endless_v1',
        'karachi_bike_max_level_v1',
      ];
      for (const k of keysToClear) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // ignore storage errors
  }

  return { totalDeleted, byCollection };
}

export interface AdminGiftResult {
  targetUid: string;
  targetName: string;
  addedDiamonds: number;
  newDiamonds: number;
}

function normalizeUidOrCodeInput(raw: string): { rawTrimmed: string; upperCode: string } {
  const cleaned = raw.trim().replace(/^uid\s*:\s*/i, '').trim();
  const upperCode = cleaned.toUpperCase().replace(/\s+/g, '');
  return { rawTrimmed: cleaned, upperCode };
}

async function resolveTargetFirebaseUid(rawInput: string): Promise<{
  uid: string;
  nameHint?: string;
} | null> {
  if (!db) return null;
  const { rawTrimmed, upperCode } = normalizeUidOrCodeInput(rawInput);
  if (!rawTrimmed) return null;

  // 1. Exact lookup in inviteCodes/{KHI-XXXX-XXX}
  if (/^[A-Z0-9-]{6,20}$/.test(upperCode)) {
    try {
      const codeSnap = await getDoc(doc(db, 'inviteCodes', upperCode));
      if (codeSnap.exists()) {
        const uid = String(codeSnap.data()?.uid || '').trim();
        if (uid) return { uid };
      }
    } catch {
      // Continue to fallback lookups
    }
  }

  // 2. Direct Firebase UID match in users/{uid}
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(rawTrimmed)) {
    try {
      const directUserSnap = await getDoc(doc(db, 'users', rawTrimmed));
      if (directUserSnap.exists()) {
        const nameHint = String(directUserSnap.data()?.name || '').trim() || undefined;
        return { uid: directUserSnap.id, nameHint };
      }
    } catch {
      // Continue to collection scans
    }
  }

  // 3. Scan riderProfiles for matching inviteCode (admin has list permission)
  try {
    const ridersSnap = await getDocs(collection(db, 'riderProfiles'));
    for (const d of ridersSnap.docs) {
      const data = d.data();
      const code = String(data?.inviteCode || '').trim().toUpperCase();
      if (code && code === upperCode) {
        return { uid: d.id, nameHint: String(data?.name || '').trim() || undefined };
      }
    }
  } catch {
    // Continue to users scan
  }

  // 4. Scan users collection and match deterministic KHI-XXXX-XXX UID code
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data();
      const name = String(data?.name || 'RIDER').trim() || 'RIDER';
      const candidate = generateCandidateInviteCode(name, d.id, 0).toUpperCase();
      if (candidate === upperCode || d.id.toUpperCase() === upperCode) {
        return { uid: d.id, nameHint: name };
      }
    }
  } catch {
    // Continue to legacy players scan
  }

  // 5. Legacy players collection fallback
  try {
    const playersSnap = await getDocs(collection(db, 'players'));
    for (const d of playersSnap.docs) {
      const data = d.data();
      const name = String(data?.name || 'RIDER').trim() || 'RIDER';
      const candidate = generateCandidateInviteCode(name, d.id, 0).toUpperCase();
      if (candidate === upperCode || d.id === rawTrimmed || d.id.toUpperCase() === upperCode) {
        return { uid: d.id, nameHint: name };
      }
    }
  } catch {
    // Ignore
  }

  return null;
}

/**
 * Developer Admin Gift: adds positive Diamonds to a target player's Firestore account by their UID
 * (supports KHI-XXXX-XXX Rider Profile UID or raw Firebase Auth UID).
 * Strictly gated server-side by Firestore Security Rules `isAdmin()` (ballp6248@gmail.com + email_verified).
 */
export async function executeAdminGiftDiamonds(
  playerUidInput: string,
  diamondAmount: number
): Promise<AdminGiftResult> {
  if (!db || !auth?.currentUser) {
    throw new Error('Admin Firebase session is not active.');
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    throw new Error('Unauthorized: Developer Admin account required.');
  }

  const amount = Math.floor(Number(diamondAmount));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
    throw new Error('Enter a valid Diamond amount (1 to 10,000,000).');
  }

  const resolved = await resolveTargetFirebaseUid(playerUidInput);
  if (!resolved) {
    throw new Error('Player UID not found. Make sure the player has signed in with Google.');
  }

  const targetUid = resolved.uid;
  const userRef = doc(db, 'users', targetUid);
  const legacyRef = doc(db, 'players', targetUid);

  try {
    const userSnap = await getDoc(userRef);
    const legacySnap = await getDoc(legacyRef);

    if (!userSnap.exists() && !legacySnap.exists()) {
      throw new Error('Player account document was not found in Firestore.');
    }

    const activeData = userSnap.exists() ? userSnap.data() : legacySnap.data();
    const currentDiamonds = Math.max(0, Math.floor(Number(activeData?.diamonds ?? 0) || 0));
    const newDiamonds = Math.min(100_000_000, currentDiamonds + amount);
    const targetName =
      String(activeData?.name || resolved.nameHint || 'Rider').trim() || 'Rider';

    if (userSnap.exists()) {
      await updateDoc(userRef, {
        diamonds: newDiamonds,
        updatedAt: serverTimestamp(),
      });
    }

    if (legacySnap.exists()) {
      await updateDoc(legacyRef, {
        diamonds: newDiamonds,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      targetUid,
      targetName,
      addedDiamonds: amount,
      newDiamonds,
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
    } catch {
      // Logged structurally
    }
    const code = (error as { code?: string })?.code;
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(code ? `Admin Gift failed (${code}): ${msg}` : msg);
  }
}
