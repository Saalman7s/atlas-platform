import Constants from 'expo-constants'

export type Brand = {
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

const extra = Constants.expoConfig?.extra as { brand?: Brand } | undefined

if (!extra?.brand) {
  throw new Error('Brand config missing. Set APP_BRAND and check app.config.ts.')
}

export const brand: Brand = extra.brand
