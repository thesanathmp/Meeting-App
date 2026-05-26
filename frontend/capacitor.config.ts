import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.meetingapp.app',
  appName: 'Meeting App',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};

export default config;
