import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.appx.fitness',
  appName: 'AppX',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
