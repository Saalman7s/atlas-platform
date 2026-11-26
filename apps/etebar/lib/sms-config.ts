// پیکربندی سرویس پیامک برای اعتبار (etebar) — fallback env-based config، مصرف‌شده در
// `lib/sms/resolve.ts`'s `resolveSmsProvider()` وقتی ردیف DB کلید ندارد (ETB-M28 دروازهٔ سازگاری).
//
// `templateId` دیگر این‌جا ثبت نمی‌شود: پیش از ETB-M28 کارت ۰۴، پروایدر آن را در ساختش می‌گرفت و
// `sendOTP()` داخلی استفاده می‌کرد؛ حالا هر پنج فرستنده (از جمله OTP) شناسهٔ قالب را صریح از
// `resolveTemplateId(purpose)` می‌گیرند و با `sendVerify()` پاس می‌دهند — نگه‌داشتنش این‌جا هم کد
// مرده بود و هم با grep «هر خواندن env قالب فقط در `lib/constants/sms.ts`» تناقض داشت.
import { smsConfigManager } from '@atlas/sms'

export function initEtebarSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'etebar',
    defaultConfig: {
      apiKey: process.env.ETEBAR_SMS_API_KEY || '',
      apiUrl: process.env.ETEBAR_SMS_API_URL,
      lineNumber: process.env.ETEBAR_SMS_LINE_NUMBER,
      devMode: process.env.ETEBAR_SMS_DEV_MODE !== 'false',
    },
  })
}

if (typeof window === 'undefined') {
  initEtebarSMSConfig()
}
