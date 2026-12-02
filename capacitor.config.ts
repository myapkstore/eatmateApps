import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.eatmatebollima.client',
  appName: 'EatMate Bollima',
  webDir: 'dist-client',
  server: { androidScheme: 'https' },
  android: { backgroundColor: '#F26B1D' },
  // over-the-air web updates (no Android Install popup); a new APK is only needed when native parts change
  plugins: { CapacitorUpdater: { autoUpdate: false, appReadyTimeout: 15000, resetWhenUpdate: true } },
};
export default config;
