// Messenger bot factory — one entry point per platform, so a caller that
// only knows the platform name (e.g. a tenant setting) doesn't need to pick
// the concrete provider class itself.

import type { MessengerBot, MessengerPlatform } from './types'
import { createBaleBot, type BaleBotConfig } from './providers/bale-bot'

export function createMessengerBot(platform: 'BALE', config: BaleBotConfig): MessengerBot
export function createMessengerBot(platform: MessengerPlatform, config?: BaleBotConfig): MessengerBot
export function createMessengerBot(platform: MessengerPlatform, config?: BaleBotConfig): MessengerBot {
  switch (platform) {
    case 'BALE':
      if (!config) throw new Error('ربات بله: پیکربندی (token, username) لازم است')
      return createBaleBot(config)

    case 'RUBIKA':
      throw new Error('روبیکا هنوز پشتیبانی نمی‌شود')

    default:
      throw new Error(`پیام‌رسان ناشناخته: ${platform as string}`)
  }
}
