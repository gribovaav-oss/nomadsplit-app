
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moneytravel.app',
  appName: 'Money & Travel',
  webDir: 'out',
  server: {
    url: 'https://studio-9950342601-eda62.web.app',
    cleartext: true,
    androidScheme: 'https'
  }
};

export default config;
