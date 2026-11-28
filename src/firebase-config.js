// ============================================================================
// FIREBASE CONFIGURATION — KARACHI BIKE RUNNER
// ============================================================================
// Option 1 (Automatic): This app is already linked to a provisioned Firebase
// project via `firebase-applet-config.json`, so REAL Google Login & Firestore
// Cloud Save work immediately.
//
// Option 2 (Your Own Firebase Project):
// Agar aap apna khud ka Firebase project use karna chahein to neeche
// `customFirebaseConfig` me apni Firebase Console keys paste kar dein:
// (Firebase Console -> Project Settings -> Your apps -> Web app config)
// ============================================================================

import provisionedConfig from '../firebase-applet-config.json';

export const customFirebaseConfig = {
  // 👇 YAHAN APNI FIREBASE KEYS PASTE KAREIN (optional override)
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_FIREBASE_APP_ID',
};

function isValidKey(val) {
  return (
    typeof val === 'string' &&
    val.trim().length > 6 &&
    !val.startsWith('YOUR_') &&
    val !== 'remixed-project-id'
  );
}

const hasCustomConfig =
  isValidKey(customFirebaseConfig.apiKey) &&
  isValidKey(customFirebaseConfig.projectId) &&
  isValidKey(customFirebaseConfig.appId);

const hasProvisionedConfig =
  provisionedConfig &&
  isValidKey(provisionedConfig.apiKey) &&
  isValidKey(provisionedConfig.projectId) &&
  isValidKey(provisionedConfig.appId);

export const isFirebaseConfigured = Boolean(hasCustomConfig || hasProvisionedConfig);

export const activeFirebaseConfig = hasCustomConfig
  ? { ...customFirebaseConfig, firestoreDatabaseId: undefined }
  : hasProvisionedConfig
    ? provisionedConfig
    : customFirebaseConfig;
