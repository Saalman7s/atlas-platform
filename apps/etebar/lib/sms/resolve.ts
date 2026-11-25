// lib/sms/resolve.ts
//
// ترتیب حل پیکربندی پیامک (DESIGN_SUMMARY.md §۳) — سازگاری به عقب، دروازهٔ انتشار ETB-M28: با
// ردیف `SmsSetting` خالی، OTP و پیامک تأیید/رد ثبت‌نام و خرید سهم و یادآوری باید بدون تغییر کار
// کنند (فقط env vars، رفتار امروز `apps/etebar/lib/sms-config.ts`).
import { createAppSMSProvider, createSMSProvider } from '@atlas/sms'
import type { SMSProvider, SMSProviderType } from '@atlas/sms'
import { SMS_PURPOSE_ENV_TEMPLATE_KEYS } from '@/lib/constants/sms'
import { getSmsSettings, type SmsSettingsRecord } from './settings'

function devModeFromSettings(settings: Pick<SmsSettingsRecord, 'devMode'>): boolean {
  return settings.devMode ?? process.env.ETEBAR_SMS_DEV_MODE !== 'false'
}

/**
 * پروایدر پیامک — ردیف DB با کلید رمزگشایی‌شدهٔ ناخالی برنده است؛ وگرنه fallback محیطی امروز
 * (`createAppSMSProvider('etebar')`) بدون تغییر. `devMode` همیشه صریح پاس داده می‌شود (نه
 * `NODE_ENV`) — هم برای سازگاری با چندین پروایدر و هم چون card 02 نشان داد `sendVerify` به
 * `NODE_ENV` اعتنا نمی‌کند.
 */
export async function resolveSmsProvider(): Promise<SMSProvider | null> {
  const settings = await getSmsSettings()
  if (settings.apiKey) {
    return createSMSProvider((settings.provider as SMSProviderType) ?? 'sms-ir', {
      apiKey: settings.apiKey,
      lineNumber: settings.lineNumber ?? undefined,
      devMode: devModeFromSettings(settings),
    })
  }
  return createAppSMSProvider('etebar')
}

/**
 * شناسهٔ قالب هر purpose — عدد مثبت در `templates[purpose]` ⇒ همان؛ وگرنه متغیر محیطی قدیمی
 * همان purpose (`SMS_PURPOSE_ENV_TEMPLATE_KEYS`) ⇒ وگرنه `null` (رفتار امروز هر فایل ارسال‌کننده:
 * یک خط لاگ «unset — skip» و خروج در call-site؛ بدون تغییر در این فایل).
 */
export async function resolveTemplateId(purpose: string): Promise<number | null> {
  const settings = await getSmsSettings()
  const fromDb = settings.templates[purpose]
  if (typeof fromDb === 'number' && Number.isInteger(fromDb) && fromDb > 0) {
    return fromDb
  }
  const envKey = SMS_PURPOSE_ENV_TEMPLATE_KEYS[purpose]
  const fromEnv = envKey ? process.env[envKey] : undefined
  if (fromEnv) {
    const parsed = Number(fromEnv)
    if (Number.isInteger(parsed) && parsed > 0) return parsed
  }
  return null
}

/** devMode — پیش‌فرض روشن، مثل رفتار امروز `apps/etebar/lib/sms-config.ts`. */
export async function resolveDevMode(): Promise<boolean> {
  return devModeFromSettings(await getSmsSettings())
}
