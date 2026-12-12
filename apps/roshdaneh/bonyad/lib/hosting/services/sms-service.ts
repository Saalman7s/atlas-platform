import { createSMSProvider, type SMSResponse, type SMSProviderType } from '@atlas/sms'
import { db } from '@/bonyad/lib/hosting/db'

/**
 * برخلاف etebar (env-based)، کانفیگ پیامک میزبان per-tenant از DB خوانده می‌شود (BR-22).
 * اگر apiKey ست نباشد، provider تنظیم‌نشده حساب می‌شود (null).
 */
export async function getTenantSmsProvider(tenantId: string) {
  const settings = await db.tenantSettings.findUnique({ where: { tenantId } })
  if (!settings?.smsApiKey) return null

  return createSMSProvider((settings.smsProvider as SMSProviderType) ?? 'sms-ir', {
    apiKey: settings.smsApiKey,
    lineNumber: settings.smsLineNumber ?? undefined,
    devMode: process.env.NODE_ENV === 'development',
  })
}

/**
 * ارسال پیامک قالب‌محور (Verify API). templateId از نگاشت پویای purpose→templateId
 * (`TenantSettings.smsTemplates`) خوانده می‌شود؛ متن پیامک در پنل سامانه پیامکی مشتری تعریف
 * شده و ما فقط پارامترها را می‌فرستیم (BR-20).
 */
export async function sendTemplateSms(
  tenantId: string,
  purpose: string,
  mobile: string,
  params: Record<string, string>
): Promise<SMSResponse> {
  const settings = await db.tenantSettings.findUnique({ where: { tenantId } })
  if (!settings?.smsApiKey) {
    return { success: false, error: 'تنظیمات پیامک این مستأجر کامل نیست' }
  }

  const templates = (settings.smsTemplates as Record<string, number>) ?? {}
  const templateId = templates[purpose]
  if (!templateId) {
    return { success: false, error: `قالب پیامک برای «${purpose}» تنظیم نشده است` }
  }

  const provider = await getTenantSmsProvider(tenantId)
  if (!provider?.sendVerify) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده است' }
  }

  return provider.sendVerify({
    mobile,
    templateId,
    parameters: Object.entries(params).map(([name, value]) => ({ name, value })),
  })
}

export async function sendOtp(tenantId: string, mobile: string, code: string): Promise<SMSResponse> {
  const settings = await db.tenantSettings.findUnique({ where: { tenantId }, select: { venueName: true } })
  return sendTemplateSms(tenantId, 'LOGIN_OTP', mobile, { CODE: code, VENUE_NAME: settings?.venueName ?? '' })
}
