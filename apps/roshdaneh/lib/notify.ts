import {
  dispatchNotification,
  type ChannelAdapter,
  type DispatchResult,
  type NotifyEvent,
  type NotifyRecipient,
} from '@atlas/notify'
import { createMessengerBot } from '@atlas/messenger'
import { createAppSMSProvider, smsConfigManager } from '@atlas/sms'
import { db as socialDb } from '@/lib/db'
import { db as foundationDb } from '@/bonyad/lib/db'
import { getNotificationPreferences } from '@/lib/notify-preferences'
import '@/lib/sms-config'

function botEnv(channel: 'bale' | 'rubika') {
  const prefix = channel === 'bale' ? 'ROSHDANEH_BALE_BOT' : 'ROSHDANEH_RUBIKA_BOT'
  const token = process.env[`${prefix}_TOKEN`]
  const username = process.env[`${prefix}_USERNAME`]
  if (!token || !username) return null
  return { token, username, baseUrl: process.env[`${prefix}_BASE_URL`] }
}

const inappAdapter: ChannelAdapter = {
  channel: 'inapp',
  async send(event, recipient) {
    await socialDb.notification.create({
      data: {
        userId: recipient.userId,
        actorId: event.actorId,
        type: event.type,
        clubId: event.clubId ?? null,
        snippet: event.body.slice(0, 200),
      },
    })
    return { ok: true }
  },
}

const smsAdapter: ChannelAdapter = {
  channel: 'sms',
  async send(event, recipient) {
    const mobile = recipient.phone
    if (!mobile) return { ok: false, error: 'شمارهٔ موبایل ثبت نشده است.' }
    const config = smsConfigManager.getAppConfig('bonyad-roshd')
    if (!config) return { ok: false, error: 'پیکربندی پیامک پیدا نشد.' }
    if (config.devMode) {
      console.info(`[notify][sms][dev] ${mobile}: ${event.title}`)
      return { ok: true }
    }
    const provider = createAppSMSProvider('bonyad-roshd')
    if (!provider) return { ok: false, error: 'سرویس پیامک در دسترس نیست.' }
    const result = await provider.sendBulk({ mobiles: [mobile], message: `${event.title}\n${event.body}` })
    return result.success ? { ok: true } : { ok: false, error: result.error ?? 'ارسال پیامک انجام نشد.' }
  },
}

function botAdapter(channel: 'bale' | 'rubika'): ChannelAdapter {
  return {
    channel,
    async send(event, recipient) {
      const env = botEnv(channel)
      if (!env) return { ok: false, error: 'ربات این کانال تنظیم نشده است.' }
      const binding = await foundationDb.notificationChannelBinding.findUnique({
        where: { userId_channel: { userId: recipient.userId, channel } },
        select: { address: true },
      })
      if (!binding) return { ok: false, error: 'حساب کاربری به ربات وصل نیست.' }
      const bot = createMessengerBot(channel === 'bale' ? 'BALE' : 'RUBIKA', env)
      await bot.sendMessage(binding.address, `${event.title}\n${event.body}`)
      return { ok: true }
    },
  }
}

const itaAdapter: ChannelAdapter = {
  channel: 'ita',
  async send() {
    return { ok: false, error: 'کانال ایتا هنوز پشتیبانی نمی‌شود.' }
  },
}

export function createRoshdanehAdapters(): ChannelAdapter[] {
  return [inappAdapter, smsAdapter, botAdapter('bale'), itaAdapter, botAdapter('rubika')]
}

export async function notifyUsers(event: NotifyEvent, recipients: NotifyRecipient[]): Promise<DispatchResult[]> {
  if (recipients.length === 0) return []
  return dispatchNotification({
    event,
    recipients,
    loadPreferences: (userId) => getNotificationPreferences(userId),
    adapters: createRoshdanehAdapters(),
  })
}
