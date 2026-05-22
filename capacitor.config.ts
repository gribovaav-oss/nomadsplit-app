import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nomadsplit.app',
  appName: 'NomadSplit',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};

export default config;