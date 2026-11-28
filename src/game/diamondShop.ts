import {
  DocumentData,
  QueryDocumentSnapshot,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ADMIN_EMAIL, AdminGiftResult, executeAdminGiftDiamonds } from './adminReset';
import { GooglePlayProductId } from './googlePlayBilling';

export interface DiamondShopPack {
  id: 'pack_60' | 'pack_325' | 'pack_660' | 'pack_1900' | 'pack_3850' | 'pack_10500';
  googlePlayProductId: GooglePlayProductId;
  baseDiamonds: number;
  giftDiamonds: number;
  totalDiamonds: number;
  priceRs: number;
  ribbonLabel: string;
  featured?: boolean;
}

export const DIAMOND_SHOP_PACKS: DiamondShopPack[] = [
  {
    id: 'pack_60',
    googlePlayProductId: 'diamond_60',
    baseDiamonds: 60,
    giftDiamonds: 0,
    totalDiamonds: 60,
    priceRs: 250,
    ribbonLabel: 'STARTER PACK',
  },
  {
    id: 'pack_325',
    googlePlayProductId: 'diamond_325',
    baseDiamonds: 300,
    giftDiamonds: 25,
    totalDiamonds: 325,
    priceRs: 1250,
    ribbonLabel: '+25 GIFT',
  },
  {
    id: 'pack_660',
    googlePlayProductId: 'diamond_860',
    baseDiamonds: 600,
    giftDiamonds: 60,
    totalDiamonds: 660,
    priceRs: 2400,
    ribbonLabel: '+60 GIFT',
  },
  {
    id: 'pack_1900',
    googlePlayProductId: 'diamond_1800',
    baseDiamonds: 1800,
    giftDiamonds: 100,
    totalDiamonds: 1900,
    priceRs: 5000,
    ribbonLabel: '+100 GIFT',
  },
  {
    id: 'pack_3850',
    googlePlayProductId: 'diamond_3650',
    baseDiamonds: 3000,
    giftDiamonds: 850,
    totalDiamonds: 3850,
    priceRs: 8500,
    ribbonLabel: '+850 SUPER GIFT',
  },
  {
    id: 'pack_10500',
    googlePlayProductId: 'diamond_10500',
    baseDiamonds: 8500,
    giftDiamonds: 2000,
    totalDiamonds: 10500,
    priceRs: 9999,
    ribbonLabel: '+2000 MEGA GIFT',
    featured: true,
  },
];

export interface DiamondPaymentRequestRecord {
  requestId: string;
  uid: string;
  playerUidCode: string;
  playerName: string;
  packId: DiamondShopPack['id'];
  baseDiamonds: number;
  giftDiamonds: number;
  totalDiamonds: number;
  priceRs: number;
  transactionId: string;
  screenshotName: string;
  screenshotDataUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAtMs: number;
}

const ADMIN_LAST_SEEN_PAYMENTS_PREFIX = 'kbr_admin_last_seen_payments_';

export function getAdminLastSeenPaymentMs(adminUid: string): number {
  if (!adminUid) return 0;
  try {
    const raw = localStorage.getItem(`${ADMIN_LAST_SEEN_PAYMENTS_PREFIX}${adminUid}`);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setAdminLastSeenPaymentMs(adminUid: string, ms: number): void {
  if (!adminUid || !Number.isFinite(ms)) return;
  try {
    localStorage.setItem(`${ADMIN_LAST_SEEN_PAYMENTS_PREFIX}${adminUid}`, String(Math.floor(ms)));
  } catch {
    // Ignore storage quota errors
  }
}

function toMillis(val: unknown, requestId?: string): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val;
  }
  if (requestId) {
    const match = /^dpr_(\d{10,16})_/.exec(requestId);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return Date.now();
}

function mapPaymentRequestDoc(d: QueryDocumentSnapshot<DocumentData>): DiamondPaymentRequestRecord {
  const data = d.data();
  const requestId = String(data.requestId || d.id);
  const baseDiamonds = Number(data.baseDiamonds || 0);
  const giftDiamonds = Number(data.giftDiamonds || 0);
  const totalDiamonds = Number(data.totalDiamonds || baseDiamonds + giftDiamonds);
  return {
    requestId,
    uid: String(data.uid || ''),
    playerUidCode: String(data.playerUidCode || ''),
    playerName: String(data.playerName || 'Rider'),
    packId: (data.packId as DiamondShopPack['id']) || 'pack_60',
    baseDiamonds,
    giftDiamonds,
    totalDiamonds,
    priceRs: Number(data.priceRs || 0),
    transactionId: String(data.transactionId || ''),
    screenshotName: String(data.screenshotName || ''),
    screenshotDataUrl: String(data.screenshotDataUrl || ''),
    status: data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending',
    createdAtMs: toMillis(data.createdAt, requestId),
  };
}

/**
 * Real-time subscription to all Diamond Shop payment requests for Developer Admin (newest first).
 * Strictly no-ops unless the verified Developer Admin account is signed in.
 */
export function subscribeAdminPaymentRequests(
  onData: (items: DiamondPaymentRequestRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!db || !auth?.currentUser) {
    return () => {};
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    return () => {};
  }

  const q = query(collection(db, 'diamondPaymentRequests'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map(mapPaymentRequestDoc);
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'diamondPaymentRequests');
      } catch {
        // Logged structurally
      }
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      onError?.(new Error(code ? `Failed to sync payment requests (${code}): ${msg}` : msg));
    }
  );
}

/**
 * Fetches all Diamond Shop payment requests for Developer Admin review (newest first).
 */
export async function fetchAdminPaymentRequests(): Promise<DiamondPaymentRequestRecord[]> {
  if (!db || !auth?.currentUser) {
    throw new Error('Admin Firebase session is not active.');
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    throw new Error('Unauthorized: Developer Admin account required.');
  }

  try {
    const q = query(collection(db, 'diamondPaymentRequests'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    const list = snap.docs.map(mapPaymentRequestDoc);
    list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, 'diamondPaymentRequests');
    } catch {
      // Logged structurally
    }
    const code = (error as { code?: string })?.code;
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(code ? `Failed to load payment requests (${code}): ${msg}` : msg);
  }
}

/**
 * Approves a pending payment request: credits the pack's full Diamonds (base + gift)
 * to the player's account instantly and marks the request as `approved`.
 */
export async function approveAdminPaymentRequest(
  req: DiamondPaymentRequestRecord
): Promise<AdminGiftResult> {
  if (!db || !auth?.currentUser) {
    throw new Error('Admin Firebase session is not active.');
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    throw new Error('Unauthorized: Developer Admin account required.');
  }

  const reqRef = doc(db, 'diamondPaymentRequests', req.requestId);
  try {
    const currentSnap = await getDoc(reqRef);
    if (!currentSnap.exists()) {
      throw new Error('Payment request no longer exists.');
    }
    const currentStatus = currentSnap.data()?.status;
    if (currentStatus !== 'pending') {
      throw new Error(`This request is already ${String(currentStatus)}.`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('This request is already')) {
      throw error;
    }
    if (error instanceof Error && error.message === 'Payment request no longer exists.') {
      throw error;
    }
    try {
      handleFirestoreError(error, OperationType.GET, `diamondPaymentRequests/${req.requestId}`);
    } catch {
      // Logged structurally
    }
    throw error instanceof Error ? error : new Error('Failed to verify payment request status.');
  }

  const fullDiamonds = Math.max(req.totalDiamonds, req.baseDiamonds + req.giftDiamonds);
  const giftRes = await executeAdminGiftDiamonds(req.uid || req.playerUidCode, fullDiamonds);

  try {
    await updateDoc(reqRef, {
      status: 'approved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `diamondPaymentRequests/${req.requestId}`);
    } catch {
      // Logged structurally
    }
    const code = (error as { code?: string })?.code;
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(
      code ? `Diamonds sent, but failed to mark request approved (${code}): ${msg}` : msg
    );
  }

  return giftRes;
}

/**
 * Rejects a pending payment request without giving any Diamonds.
 */
export async function rejectAdminPaymentRequest(requestId: string): Promise<void> {
  if (!db || !auth?.currentUser) {
    throw new Error('Admin Firebase session is not active.');
  }
  const authEmail = (auth.currentUser.email || '').trim().toLowerCase();
  if (authEmail !== ADMIN_EMAIL) {
    throw new Error('Unauthorized: Developer Admin account required.');
  }

  try {
    await updateDoc(doc(db, 'diamondPaymentRequests', requestId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `diamondPaymentRequests/${requestId}`);
    } catch {
      // Logged structurally
    }
    const code = (error as { code?: string })?.code;
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(code ? `Failed to reject request (${code}): ${msg}` : msg);
  }
}
