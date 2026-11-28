// Real Firebase Authentication (Google + Facebook) & Firestore SDK Initialization
import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  FacebookAuthProvider,
  GoogleAuthProvider,
  User,
  browserLocalPersistence,
  getAuth,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import { activeFirebaseConfig, isFirebaseConfigured } from './firebase-config.js';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(activeFirebaseConfig);
  authInstance = getAuth(app);
  // Ensure Firebase Auth keeps the Google session across app restarts
  void setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback to default SDK persistence if storage restricted
  });
  // CRITICAL: Use provisioned firestoreDatabaseId when present so Enterprise Firestore connects cleanly
  dbInstance = activeFirebaseConfig.firestoreDatabaseId
    ? getFirestore(app, activeFirebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export const firebaseConfigured: boolean = isFirebaseConfigured;
export const auth: Auth | null = authInstance;
export const db: Firestore | null = dbInstance;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('public_profile');
facebookProvider.addScope('email');

/** Structured Firestore error logger & thrower for permission/config diagnostics */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/** Live Firestore server connectivity check (returns true only if server responds) */
export async function checkFirebaseServerConnection(): Promise<boolean> {
  if (!db || !firebaseConfigured) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '').toLowerCase()
        : '';
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    // Permission denied proves Firestore server responded over the network
    if (code === 'permission-denied' || msg.includes('missing or insufficient permissions')) {
      return true;
    }
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

/** Startup Firestore server connectivity check */
async function testConnection() {
  await checkFirebaseServerConnection();
}
void testConnection();

export interface RealSignInResult {
  user: User;
  provider: 'google' | 'facebook';
}

export async function signInWithGoogleReal(): Promise<RealSignInResult> {
  if (!auth || !firebaseConfigured) {
    throw new Error('Add Firebase Keys');
  }
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Fallback to default SDK persistence if storage restricted
  }
  const cred = await signInWithPopup(auth, googleProvider);
  console.log(
    `[Google Login] Firebase Auth UID: ${cred.user.uid} | Email: ${cred.user.email || ''} | Name: ${cred.user.displayName || ''}`
  );
  return { user: cred.user, provider: 'google' };
}

export async function signInWithFacebookReal(): Promise<RealSignInResult> {
  if (!auth || !firebaseConfigured) {
    throw new Error('Add Firebase Keys');
  }
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Fallback to default SDK persistence if storage restricted
  }
  const cred = await signInWithPopup(auth, facebookProvider);
  return { user: cred.user, provider: 'facebook' };
}

export async function signOutReal(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

/** Maps Firebase Auth error codes into clear English messages (never fake login!) */
export function formatFirebaseAuthError(error: unknown, providerName: 'Google' | 'Facebook'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (msg.includes('Add Firebase Keys')) {
    return 'Please add your Firebase keys in src/firebase-config.js.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return `${providerName} login popup was closed. Please try again.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the popup. Please allow popups and try again.';
  }
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return `${providerName} login is not enabled in Firebase Console. Enable ${providerName} in Firebase Console -> Authentication -> Sign-in method.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'This email is already registered with another login provider. Please sign in with that account.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Check your internet connection and try again.';
  }
  return `${providerName} login failed: ${msg}`;
}
