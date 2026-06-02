// SMS Provider Factory

import type { SMSConfig, SMSProvider } from './types'
import { SMSIRProvider } from './providers/sms-ir'

export type SMSProviderType = 'sms-ir' | 'kavenegar' | 'custom'

/**
 * Create SMS provider instance
 * @param provider - Provider type
 * @param config - Provider configuration
 * @returns SMSProvider instance
 */
export function createSMSProvider(
  provider: SMSProviderType,
  config: SMSConfig
): SMSProvider {
  switch (provider) {
    case 'sms-ir':
      return new SMSIRProvider(config)
    
    // Future providers can be added here
    // case 'kavenegar':
    //   return new KavenegarProvider(config)
    
    default:
      throw new Error(`Unknown SMS provider: ${provider}`)
  }
}
