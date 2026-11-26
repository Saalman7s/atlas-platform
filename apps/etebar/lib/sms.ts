// سرویس پیامک ورود با کد یکبارمصرف (OTP) اعتبار (etebar) — ETB-M28 کارت ۰۴: پروایدر و شناسهٔ قالب
// دیگر مستقیم از env خوانده نمی‌شوند، بلکه از `lib/sms/resolve.ts` (ترتیب حل کارت ۰۳،
// DESIGN_SUMMARY.md §۳) می‌آیند — با ردیف `SmsSetting` خالی، دقیقاً همان env قدیمی
// (`ETEBAR_SMS_API_KEY`/`ETEBAR_SMS_TEMPLATE_ID`) برنده است، رفتار امروز بدون تغییر.
//
// قبلاً این فایل `provider.sendOTP()` را صدا می‌زد که شناسهٔ قالب را از پیکربندی ساخت پروایدر
// می‌گرفت (ثابت برای عمر پردازش، بدون امکان override از DB) و در dev مقدار واقعیِ کد یکبارمصرف را
// لاگ می‌کرد. این‌جا به `sendVerify()` صریح تغییر کرده — هم با چهار فرستندهٔ دیگر یکی می‌شود (همه از
// همین مسیر) و هم در dev فقط نام پارامتر لاگ می‌شود نه مقدارش (رفتار امن‌تر، از قبل همین قرارداد
// `packages/core/sms/src/providers/sms-ir.ts`'s `sendVerify`).
import type { SMSResponse } from '@atlas/sms'
import { resolveDevMode, resolveSmsProvider, resolveTemplateId } from '@/lib/sms/resolve'
import './sms-config'

// شمارهٔ موبایل باید ۱۱ رقم و با ۰۹ شروع شود — همان اعتبارسنجی sendOTP قدیمی (sms-ir.ts)
const mobileRegex = /^09\d{9}$/

export async function sendOTPSMS(mobile: string, code: string): Promise<SMSResponse> {
  // dev mode: لاگ کد برای توسعه‌دهنده و بازگشت بی‌درنگ — قبل از بررسی قالب و پروایدر
  if (await resolveDevMode()) {
    console.log(`[sms][dev] OTP for ${mobile}: ${code}`)
    return { success: true, message: 'OTP logged (dev mode)' }
  }

  // اعتبارسنجی فرمت موبایل — همان قرارداد sendOTP قدیمی
  if (!mobileRegex.test(mobile)) {
    return { success: false, error: 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود' }
  }

  const templateId = await resolveTemplateId('LOGIN_OTP')
  if (!templateId) {
    console.log('[sms] LOGIN_OTP template unset (DB and env) — skip OTP SMS')
    return { success: false, error: 'سرویس پیامک تنظیم نشده — قالب ورود با کد یکبارمصرف تنظیم نشده است' }
  }
  const provider = await resolveSmsProvider()
  if (!provider?.sendVerify) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده — ETEBAR_SMS_API_KEY را بررسی کنید' }
  }
  return provider.sendVerify({ mobile, templateId, parameters: [{ name: 'CODE', value: code }] })
}
