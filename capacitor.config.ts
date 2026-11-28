const config = {
  appId: 'com.haris.karachibikerunnergame3d',
  appName: 'Karachi Bike Runner',
  webDir: 'dist',
  plugins: {
    AdMob: {
      // Configure your real AdMob App ID in android/app/src/main/AndroidManifest.xml
      // (com.google.android.gms.ads.APPLICATION_ID) and ios/App/App/Info.plist (GADApplicationIdentifier).
      initializeForTesting: false,
    },
    NativePurchases: {
      autoFinishTransactions: true,
    },
  },
};

export default config;
