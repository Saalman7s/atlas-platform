// Source: apps/etebar/lib/sms.ts (provider lookup) + apps/etebar/lib/sms-config.ts
// (`smsConfigManager.registerApp`), adapted so devMode defaults ON (ت۱۰ — nothing leaves the
// machine) and every send is persisted as an `SmsMessage` row: that row *is* the fake outbox
// card 12 renders, so it must exist whether the provider call "succeeds" or not.
//
// No operator key, line number or template id is added to any env file — `devMode` is the only
// switch, and `BARNAME_SMS_DEV_MODE=false` is the only way to flip it. `apiKey` is a placeholder
// because the devMode branch in every `@atlas/sms` provider (`providers/{sms-ir,melipayamak}.ts`)
// returns before ever reading it.
import { createAppSMSProvider, smsConfigManager } from '@atlas/sms'
import type { SMSResponse } from '@atlas/sms'
import { db } from '@/lib/db'

function initBarnameSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'barname',
    defaultConfig: {
      apiKey: '',
      devMode: process.env.BARNAME_SMS_DEV_MODE !== 'false',
    },
  })
}

if (typeof window === 'undefined') {
  initBarnameSMSConfig()
}

let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null

function getProvider() {
  if (!cachedProvider) {
    cachedProvider = createAppSMSProvider('barname')
  }
  return cachedProvider
}

export interface SendSmsInput {
  carrierId: string
  to: string
  template: string
  body: string
  waybillId?: string
}

/**
 * Queues an `SmsMessage` row, attempts the send through the devMode provider, then marks the row
 * `SENT` or `FAILED`. The row is written before the provider call and always updated afterward —
 * including when the provider throws — so the outbox reflects every attempt, not just the ones
 * that made it to the network (which, in `devMode`, is none of them).
 */
export async function sendSms(input: SendSmsInput): Promise<SMSResponse> {
  const message = await db.smsMessage.create({
    data: {
      carrierId: input.carrierId,
      to: input.to,
      template: input.template,
      body: input.body,
      waybillId: input.waybillId,
      status: 'QUEUED',
    },
  })

  const provider = getProvider()
  if (!provider) {
    await db.smsMessage.update({ where: { id: message.id }, data: { status: 'FAILED' } })
    return { success: false, error: 'سرویس پیامک تنظیم نشده است' }
  }

  let result: SMSResponse
  try {
    result = await provider.sendBulk({ mobiles: [input.to], message: input.body })
  } catch (error) {
    result = { success: false, error: error instanceof Error ? error.message : 'خطای ناشناخته' }
  }

  await db.smsMessage.update({
    where: { id: message.id },
    data: {
      status: result.success ? 'SENT' : 'FAILED',
      sentAt: result.success ? new Date() : undefined,
    },
  })

  return result
}
