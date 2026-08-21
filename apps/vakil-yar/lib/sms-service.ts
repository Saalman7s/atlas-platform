// کانفیگ پیامک per-tenant از DB خوانده می‌شود (الگو: apps/mizban/lib/services/sms-service.ts)
// برخلاف sendTemplateSms مبتنی‌بر Verify API مزبان، اینجا از provider.sendOTP() استفاده
// می‌شود چون در dev mode (بدون apiKey واقعی) کد را در کنسول لاگ می‌کند به‌جای فراخوانی واقعی —
// دقیقاً رفتاری که برای تست محلی OTP لازم است (رجوع کنید به packages/core/sms/src/providers/sms-ir.ts).
import { createSMSProvider, type SMSResponse, type SMSProviderType } from '@atlas/sms'
import { db } from '@/lib/db'

export async function getTenantSmsProvider(tenantId: string) {
  const settings = await db.tenantSettings.findUnique({ where: { tenantId } })
  if (!settings?.smsApiKey) return null

  return createSMSProvider((settings.smsProvider as SMSProviderType) ?? 'sms-ir', {
    apiKey: settings.smsApiKey,
    lineNumber: settings.smsLineNumber ?? undefined,
    devMode: process.env.NODE_ENV === 'development',
  })
}

export async function sendLoginOtpSms(tenantId: string, mobile: string, code: string): Promise<SMSResponse> {
  const provider = await getTenantSmsProvider(tenantId)
  if (!provider) {
    return { success: false, error: 'تنظیمات پیامک این مؤسسه کامل نیست — با مدیر سامانه تماس بگیرید' }
  }
  return provider.sendOTP({ mobile, code })
}

// برای متن آزاد (مثل یادآوری جلسه‌ی دادگاه) از sendBulk استفاده می‌شود، نه sendOTP —
// همان دلیل dev-mode فوق برایش هم صدق می‌کند (رجوع به lib/jobs/session-reminders.ts).
export async function sendReminderSms(tenantId: string, mobile: string, message: string): Promise<SMSResponse> {
  const provider = await getTenantSmsProvider(tenantId)
  if (!provider) {
    return { success: false, error: 'تنظیمات پیامک این مؤسسه کامل نیست' }
  }
  return provider.sendBulk({ mobiles: [mobile], message })
}
