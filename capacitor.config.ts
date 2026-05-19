import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.peerassist',
  appName: 'PeerAssist',
  webDir: 'dist',
  server: {
    url: 'https://peer-assist-app.lovable.app',
    cleartext: true,
  },
};

export default config;
