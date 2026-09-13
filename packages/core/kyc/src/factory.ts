import type { KycConfig, KycProvider } from './types'
import { createZohalProvider } from './providers/zohal/zohal-provider'
import { createMockProvider } from './providers/mock/mock-provider'

export function createKycProvider(config: KycConfig): KycProvider {
  if (config.provider === 'zohal') return createZohalProvider(config)
  return createMockProvider(config)
}
