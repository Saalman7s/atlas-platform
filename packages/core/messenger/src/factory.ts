// Messenger bot factory — one entry point per platform, so a caller that
// only knows the platform name (e.g. a tenant setting) doesn't need to pick
// the concrete provider class itself.

import type { MessengerBot, MessengerPlatform } from './types'
import { createBaleBot, type BaleBotConfig } from './providers/bale-bot'
import { createRubikaBot, type RubikaBotConfig } from './providers/rubika-bot'

export function createMessengerBot(platform: 'BALE', config: BaleBotConfig): MessengerBot<number>
export function createMessengerBot(platform: 'RUBIKA', config: RubikaBotConfig): MessengerBot<string>
export function createMessengerBot(
  platform: MessengerPlatform,
  config?: BaleBotConfig | RubikaBotConfig
): MessengerBot<number> | MessengerBot<string>
export function createMessengerBot(
  platform: MessengerPlatform,
  config?: BaleBotConfig | RubikaBotConfig
): MessengerBot<number> | MessengerBot<string> {
  switch (platform) {
    case 'BALE':
      if (!config) throw new Error('ربات بله: پیکربندی (token, username) لازم است')
      return createBaleBot(config as BaleBotConfig)

    case 'RUBIKA':
      if (!config) throw new Error('ربات روبیکا: پیکربندی (token, username) لازم است')
      return createRubikaBot(config as RubikaBotConfig)

    default:
      throw new Error(`پیام‌رسان ناشناخته: ${platform as string}`)
  }
}
