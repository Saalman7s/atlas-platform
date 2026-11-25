/**
 * پیامک یادآوری «اطلاعات عضویت شما در تعاونی نیاز به اصلاح دارد» — دکمهٔ اختیاری مدیر در تب
 * «نیازمند اصلاح» (SHAREHOLDER_REGISTER.md §۵.۲). نیاز به قالب SMS.ir دارد؛ اگر قالب تنظیم نشده،
 * دکمه در UI غیرفعال با توضیح می‌شود (`isRemindSmsTemplateConfigured()`).
 *
 * ETB-M28 کارت ۰۴: شناسهٔ قالب از `resolveTemplateId('SHAREHOLDER_REMINDER')` می‌آید — ردیف
 * `SmsSetting` اگر داشت وگرنه env قدیمی `ETEBAR_SMS_SHAREHOLDER_REMINDER_TEMPLATE_ID`. چون شناسه
 * حالا می‌تواند از DB بیاید، دیگر در import-time سنکرون قابل محاسبه نیست — به همین دلیل ثابت
 * ماژول‌سطح `REMIND_SMS_TEMPLATE_CONFIGURED` به تابع async `isRemindSmsTemplateConfigured()`
 * تبدیل شده (تنها call-site: `app/api/shares/needs-correction/route.ts`).
 */
import type { SMSResponse } from '@atlas/sms'
import { resolveSmsProvider, resolveTemplateId } from '@/lib/sms/resolve'

/** آیا قالب یادآوری در دسترس است (DB یا env) — دکمهٔ UI روی این گیت می‌خورد. */
export async function isRemindSmsTemplateConfigured(): Promise<boolean> {
  return (await resolveTemplateId('SHAREHOLDER_REMINDER')) != null
}

export async function sendShareholderReminderSMS(mobile: string): Promise<SMSResponse> {
  const templateId = await resolveTemplateId('SHAREHOLDER_REMINDER')
  if (!templateId) {
    return { success: false, error: 'قالب پیامک یادآوری تنظیم نشده است — ETEBAR_SMS_SHAREHOLDER_REMINDER_TEMPLATE_ID را تنظیم کنید' }
  }
  const provider = await resolveSmsProvider()
  if (!provider?.sendVerify) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده یا از قالب پشتیبانی نمی‌کند' }
  }
  return provider.sendVerify({ mobile, templateId, parameters: [] })
}
