export interface ActiveFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export declare const customFirebaseConfig: ActiveFirebaseConfig;
export declare const isFirebaseConfigured: boolean;
export declare const activeFirebaseConfig: ActiveFirebaseConfig;
