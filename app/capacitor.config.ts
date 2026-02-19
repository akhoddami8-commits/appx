import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.appx.fitness',
  appName: 'AppX',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: [
      'accounts.google.com',
      'api.prod.whoop.com',
      '*.supabase.co',
      'appx-app.vercel.app',
    ],
  },
  ios: {
    allowsLinkPreview: false,
    scrollEnabled: true,
  },
}

export default config
