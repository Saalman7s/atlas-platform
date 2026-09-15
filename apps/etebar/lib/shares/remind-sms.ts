/**
 * پیامک یادآوری «اطلاعات عضویت شما در تعاونی نیاز به اصلاح دارد» — دکمهٔ اختیاری مدیر در تب
 * «نیازمند اصلاح» (SHAREHOLDER_REGISTER.md §۵.۲). نیاز به قالب SMS.ir دارد؛ اگر قالب تنظیم نشده،
 * دکمه در UI غیرفعال با توضیح می‌شود (`REMIND_SMS_TEMPLATE_CONFIGURED`).
 */
import { createAppSMSProvider } from '@atlas/sms'
import type { SMSResponse } from '@atlas/sms'

const REMINDER_TEMPLATE_ID = process.env.ETEBAR_SMS_SHAREHOLDER_REMINDER_TEMPLATE_ID

export const REMIND_SMS_TEMPLATE_CONFIGURED = !!REMINDER_TEMPLATE_ID

export async function sendShareholderReminderSMS(mobile: string): Promise<SMSResponse> {
  if (!REMINDER_TEMPLATE_ID) {
    return { success: false, error: 'قالب پیامک یادآوری تنظیم نشده است — ETEBAR_SMS_SHAREHOLDER_REMINDER_TEMPLATE_ID را تنظیم کنید' }
  }
  const provider = createAppSMSProvider('etebar')
  if (!provider?.sendVerify) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده یا از قالب پشتیبانی نمی‌کند' }
  }
  return provider.sendVerify({ mobile, templateId: Number(REMINDER_TEMPLATE_ID), parameters: [] })
}
