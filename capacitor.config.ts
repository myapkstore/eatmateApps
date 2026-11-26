import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.eatmatebollima.client',
  appName: 'EatMate Bollima',
  webDir: 'dist-client',
  server: { androidScheme: 'https' },
  android: { backgroundColor: '#090909' },
};
export default config;
