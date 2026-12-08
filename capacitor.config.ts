import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cgrgroups.pos',
  appName: 'CGR GROUPS POS',
  webDir: 'dist',
  android: {
    allowMixedContent: true
  }
};

export default config;