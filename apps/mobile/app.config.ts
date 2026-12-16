import type { ExpoConfig, ConfigContext } from 'expo/config'
import fs from 'fs'
import path from 'path'

type BrandConfig = {
  name: string
  shortName: string
  applicationId: string
  scheme: string
  colors: { primary: string; background: string; surface: string; text: string }
  apiBaseUrl: string
  rootTenantId: string | null
  modules: string[]
  updatesChannel: string
  push: { selfHostedUrl: string }
  storeLinks: Record<string, string>
}

const brandSlug = process.env.APP_BRAND ?? 'roshdaneh'
const brandDir = path.join(__dirname, 'brands', brandSlug)
const brandFile = path.join(brandDir, 'brand.json')
if (!fs.existsSync(brandFile)) {
  throw new Error(`Unknown APP_BRAND "${brandSlug}". Add apps/mobile/brands/${brandSlug}/brand.json first.`)
}
const brand = JSON.parse(fs.readFileSync(brandFile, 'utf8')) as BrandConfig

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: brand.name,
  slug: `atlas-${brandSlug}`,
  version: '1.0.0',
  orientation: 'portrait',
  icon: path.join(brandDir, 'icon.png'),
  scheme: brand.scheme,
  userInterfaceStyle: 'dark',
  backgroundColor: brand.colors.background,
  android: {
    package: brand.applicationId,
    adaptiveIcon: {
      foregroundImage: path.join(brandDir, 'adaptive-icon.png'),
      backgroundColor: brand.colors.background,
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: path.join(brandDir, 'notification-icon.png'),
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: brand.colors.background,
        image: path.join(brandDir, 'splash.png'),
        imageWidth: 160,
      },
    ],
    [
      'expo-localization',
      {
        supportsRTL: true,
        forcesRTL: true,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    brandSlug,
    brand,
    supportsRTL: true,
    forcesRTL: true,
  },
})
