// SMS Provider Factory

import type { SMSConfig, SMSProvider } from './types'
import { SMSIRProvider } from './providers/sms-ir'
import { MeliPayamakProvider } from './providers/melipayamak'
import { BaleSafirProvider } from './providers/bale-safir'

export type SMSProviderType = 'sms-ir' | 'melipayamak' | 'kavenegar' | 'custom' | 'bale-safir'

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

    case 'melipayamak':
      return new MeliPayamakProvider(config)

    case 'bale-safir':
      return new BaleSafirProvider(config)

    // Future providers can be added here
    // case 'kavenegar':
    //   return new KavenegarProvider(config)
    
    default:
      throw new Error(`Unknown SMS provider: ${provider}`)
  }
}
