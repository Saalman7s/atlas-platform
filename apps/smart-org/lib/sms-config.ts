// پیکربندی سرویس پیامک برای کنسول سشن‌ها (کارت ۲۹) — الگو: apps/etebar/lib/sms-config.ts
// @atlas/sms قبلاً در apps/smart-org/package.json نبود (DESIGN.md §۲ سنجیده) — این فایل
// همان وابستگی تازه‌ای است که بدونش کارت با module-not-found می‌خورد.
import { smsConfigManager } from '@atlas/sms'

export function initSmartOrgSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'smart-org',
    defaultConfig: {
      apiKey: process.env.SMART_ORG_SMS_API_KEY || '',
      apiUrl: process.env.SMART_ORG_SMS_API_URL,
      lineNumber: process.env.SMART_ORG_SMS_LINE_NUMBER,
      templateId: process.env.SMART_ORG_SMS_TEMPLATE_ID,
      // سنجیده (DESIGN.md §۲): ارائه‌دهنده‌ی پیامک در dev پیکربندی نیست ⇒
      // SMART_ORG_SMS_API_KEY خالی می‌ماند و devMode (پیش‌فرض true در dev)
      // باعث لاگ‌شدن کد به‌جای ارسال واقعی می‌شود — هرگز کرش نمی‌کند.
      devMode: process.env.SMART_ORG_SMS_DEV_MODE !== 'false',
    },
  })
}

if (typeof window === 'undefined') {
  initSmartOrgSMSConfig()
}
