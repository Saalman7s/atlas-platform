// زنجیره‌ی تحویل کد ورود (کارت ۸الف fixes-0821، SMO-M55، تصمیم سعید ۰۸/۲۲):
// BALE ⇒ سفیر بله، ربات بله، ربات روبیکا، پیامک. RUBIKA ⇒ ربات روبیکا، پیامک.
// SMS ⇒ مستقیم پیامک.
//
// هر مرحله یکی از سه سرنوشت دارد: `ok` (ارسال شد، زنجیره همین‌جا تمام
// می‌شود)، `rejected` (env یا پیوند ندارد — بی تلاش واقعی، می‌رود مرحله‌ی
// بعد)، `error` (تلاش کرد و خطا خورد — می‌رود مرحله‌ی بعد). «رد» با «خطا»
// عمداً جداست: رد یعنی این مرحله برای این کاربر اصلاً قابل استفاده نیست، خطا
// یعنی سرویس پاسخ نداد — هر دو باعث رفتن به مرحله‌ی بعد می‌شوند ولی لاگشان
// برای عیب‌یابی فرق دارد.
//
// 🔴 امنیت: هیچ خطی از این فایل کد تایید یا token را لاگ نمی‌کند — فقط
// step/result/reason (و برای سفیر balance، که شاهد هزینه است، نه راز).
import { createMessengerBot } from '@atlas/messenger'
import { createSMSProvider, createAppSMSProvider } from '@atlas/sms'
import '@/lib/sms-config'
import { db, type LoginCodeChannel, type LoginCodePreference, type MessengerPlatform } from '@/lib/db'

export type DeliveryStep = 'SAFIR' | 'BALE_BOT' | 'RUBIKA_BOT' | 'SMS'
export type DeliveryOutcome = 'ok' | 'rejected' | 'error'

export interface DeliveryAttempt {
  step: DeliveryStep
  result: DeliveryOutcome
  reason?: string
}

export interface DeliverLoginCodeInput {
  userId: string
  mobile: string
  code: string
  channel: LoginCodeChannel
  // کارت ۱۴ fixes-0821 — ترجیح کاربر (`User.loginCodePreference`، پیش‌فرض
  // AUTO). اختیاری تا هر فراخوان قدیمی‌تر یا چک بی preference هم کار کند.
  preference?: LoginCodePreference
}

export interface DeliverLoginCodeResult {
  ok: boolean
  via: DeliveryStep | null
  attempts: DeliveryAttempt[]
  error?: string
}

const CHAIN_BY_CHANNEL: Record<LoginCodeChannel, DeliveryStep[]> = {
  BALE: ['SAFIR', 'BALE_BOT', 'RUBIKA_BOT', 'SMS'],
  RUBIKA: ['RUBIKA_BOT', 'SMS'],
  SMS: ['SMS'],
}

// کارت ۱۴ fixes-0821: ترجیح کاربر (`preference`، غیر AUTO) فقط وقتی اثر
// دارد که همان مرحله واقعاً در زنجیره‌ی کانال workspace باشد — وگرنه بی‌اثر
// می‌ماند و ترتیب امروز اجرا می‌شود (نه خطا، نه حذف مراحل دیگر). وقتی اثر
// دارد، فقط *ترتیب* عوض می‌شود: مرحله‌ی ترجیحی اول می‌رود، بقیه‌ی زنجیره به
// همان ترتیب قبلی‌اش پشتیبان می‌ماند (نه حذف، نه بازآرایی بیشتر).
function reorderChainForPreference(chain: DeliveryStep[], preference?: LoginCodePreference): DeliveryStep[] {
  if (!preference || preference === 'AUTO') return chain
  const preferredStep = preference as DeliveryStep // 'SAFIR' | 'BALE_BOT' | 'RUBIKA_BOT' — همان نام‌ها
  if (!chain.includes(preferredStep)) return chain
  return [preferredStep, ...chain.filter((step) => step !== preferredStep)]
}

function logAttempt(step: DeliveryStep, result: DeliveryOutcome, extra?: Record<string, unknown>): void {
  console.log('[login-code-delivery]', JSON.stringify({ step, result, ...extra }))
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'خطای نامشخص'
}

async function botLinkFor(userId: string, platform: MessengerPlatform) {
  return db.messengerLink.findUnique({ where: { userId_platform: { userId, platform } } })
}

// `*_BASE_URL` فقط برای چک/تست داخلی — سرور واقعی پیش‌فرض می‌ماند، هیچ‌جا در
// .env.example سند نشده چون تنظیمش برای یک استقرار واقعی معنا ندارد.
//
// افزوده‌ی SMO-M56 (۰۸/۲۲): سفیر v3 (api-access-key + bot_id، کارت ۱۳) اولویت
// دارد؛ v2 (OAuth2 client_id/secret) پشتیبان می‌ماند — `BaleSafirProvider`
// خودش همین اولویت را دارد (packages/core/sms/src/providers/bale-safir.ts:۸۶-۱۰۹:
// apiKey+botId یعنی v3، وگرنه clientId+clientSecret یعنی v2). این‌جا پیش از
// ساختن provider همان دو حالت را چک می‌کنیم تا «هیچ‌کدام نبود» رد شود، نه
// خطای سازنده‌ی provider (که outcome اش `error` است، نه `rejected`).
async function trySafir(mobile: string, code: string): Promise<DeliveryAttempt> {
  const apiKey = process.env.SMART_ORG_BALE_SAFIR_API_KEY
  const botId = process.env.SMART_ORG_BALE_SAFIR_BOT_ID
  const clientId = process.env.SMART_ORG_BALE_SAFIR_CLIENT_ID
  const clientSecret = process.env.SMART_ORG_BALE_SAFIR_CLIENT_SECRET
  const hasV3 = !!apiKey && !!botId
  const hasV2 = !!clientId && !!clientSecret
  if (!hasV3 && !hasV2) {
    logAttempt('SAFIR', 'rejected', { reason: 'no-env' })
    return { step: 'SAFIR', result: 'rejected', reason: 'سفیر بله تنظیم نشده است' }
  }
  try {
    const provider = createSMSProvider('bale-safir', {
      apiKey: apiKey ?? '',
      botId,
      clientId,
      clientSecret,
      apiUrl: process.env.SMART_ORG_BALE_SAFIR_BASE_URL,
    })
    const res = await provider.sendOTP({ mobile, code })
    if (res.success) {
      logAttempt('SAFIR', 'ok', { balance: res.balance })
      return { step: 'SAFIR', result: 'ok' }
    }
    logAttempt('SAFIR', 'error', { reason: res.error, balance: res.balance })
    return { step: 'SAFIR', result: 'error', reason: res.error ?? 'خطای نامشخص' }
  } catch (error) {
    const reason = errorMessage(error)
    logAttempt('SAFIR', 'error', { reason })
    return { step: 'SAFIR', result: 'error', reason }
  }
}

async function tryBaleBot(userId: string, code: string): Promise<DeliveryAttempt> {
  const token = process.env.SMART_ORG_BALE_BOT_TOKEN
  const username = process.env.SMART_ORG_BALE_BOT_USERNAME
  if (!token || !username) {
    logAttempt('BALE_BOT', 'rejected', { reason: 'no-env' })
    return { step: 'BALE_BOT', result: 'rejected', reason: 'ربات بله تنظیم نشده است' }
  }
  const link = await botLinkFor(userId, 'BALE')
  if (!link) {
    logAttempt('BALE_BOT', 'rejected', { reason: 'no-link' })
    return { step: 'BALE_BOT', result: 'rejected', reason: 'کاربر ربات بله را start نکرده است' }
  }
  try {
    const bot = createMessengerBot('BALE', { token, username, baseUrl: process.env.SMART_ORG_BALE_BOT_BASE_URL })
    await bot.sendMessage(link.chatId, `کد ورود شما: ${code}`)
    logAttempt('BALE_BOT', 'ok')
    return { step: 'BALE_BOT', result: 'ok' }
  } catch (error) {
    const reason = errorMessage(error)
    logAttempt('BALE_BOT', 'error', { reason })
    return { step: 'BALE_BOT', result: 'error', reason }
  }
}

async function tryRubikaBot(userId: string, code: string): Promise<DeliveryAttempt> {
  const token = process.env.SMART_ORG_RUBIKA_BOT_TOKEN
  const username = process.env.SMART_ORG_RUBIKA_BOT_USERNAME
  if (!token || !username) {
    logAttempt('RUBIKA_BOT', 'rejected', { reason: 'no-env' })
    return { step: 'RUBIKA_BOT', result: 'rejected', reason: 'ربات روبیکا تنظیم نشده است' }
  }
  const link = await botLinkFor(userId, 'RUBIKA')
  if (!link) {
    logAttempt('RUBIKA_BOT', 'rejected', { reason: 'no-link' })
    return { step: 'RUBIKA_BOT', result: 'rejected', reason: 'کاربر ربات روبیکا را start نکرده است' }
  }
  try {
    const bot = createMessengerBot('RUBIKA', { token, username, baseUrl: process.env.SMART_ORG_RUBIKA_BOT_BASE_URL })
    await bot.sendMessage(link.chatId, `کد ورود شما: ${code}`)
    logAttempt('RUBIKA_BOT', 'ok')
    return { step: 'RUBIKA_BOT', result: 'ok' }
  } catch (error) {
    const reason = errorMessage(error)
    logAttempt('RUBIKA_BOT', 'error', { reason })
    return { step: 'RUBIKA_BOT', result: 'error', reason }
  }
}

async function trySms(mobile: string, code: string): Promise<DeliveryAttempt> {
  const provider = createAppSMSProvider('smart-org')
  if (!provider) {
    // سنجیده پیش از این کارت (DESIGN.md §۲): ارائه‌دهنده در dev پیکربندی
    // نیست ⇒ کرش نکن، فقط لاگ. امروز هم همین است — این مرحله هرگز صف را
    // کور نمی‌کند.
    console.log(`[login-code-delivery][dev] no SMS provider configured`)
    logAttempt('SMS', 'ok', { dev: true })
    return { step: 'SMS', result: 'ok' }
  }
  try {
    const res = await provider.sendOTP({ mobile, code })
    if (res.success) {
      logAttempt('SMS', 'ok')
      return { step: 'SMS', result: 'ok' }
    }
    logAttempt('SMS', 'error', { reason: res.error })
    return { step: 'SMS', result: 'error', reason: res.error ?? 'خطای نامشخص' }
  } catch (error) {
    const reason = errorMessage(error)
    logAttempt('SMS', 'error', { reason })
    return { step: 'SMS', result: 'error', reason }
  }
}

async function runStep(step: DeliveryStep, input: DeliverLoginCodeInput): Promise<DeliveryAttempt> {
  switch (step) {
    case 'SAFIR':
      return trySafir(input.mobile, input.code)
    case 'BALE_BOT':
      return tryBaleBot(input.userId, input.code)
    case 'RUBIKA_BOT':
      return tryRubikaBot(input.userId, input.code)
    case 'SMS':
      return trySms(input.mobile, input.code)
  }
}

/**
 * تحویل کد ورود — کانال workspace زنجیره را تعیین می‌کند؛ ترجیح کاربر
 * (کارت ۱۴ fixes-0821) اگر در همان زنجیره باشد اول امتحان می‌شود، بقیه به
 * ترتیب قبلی پشتیبان می‌مانند. اولین مرحله‌ی موفق `via` می‌شود.
 */
export async function deliverLoginCode(input: DeliverLoginCodeInput): Promise<DeliverLoginCodeResult> {
  const baseChain = CHAIN_BY_CHANNEL[input.channel] ?? CHAIN_BY_CHANNEL.SMS
  const chain = reorderChainForPreference(baseChain, input.preference)
  const attempts: DeliveryAttempt[] = []
  for (const step of chain) {
    const attempt = await runStep(step, input)
    attempts.push(attempt)
    if (attempt.result === 'ok') {
      return { ok: true, via: step, attempts }
    }
  }
  return { ok: false, via: null, attempts, error: 'ارسال کد ممکن نشد' }
}
