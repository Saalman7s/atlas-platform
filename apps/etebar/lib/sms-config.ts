// پیکربندی سرویس پیامک برای اعتبار (etebar)
import { smsConfigManager } from '@atlas/sms'

export function initEtebarSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'etebar',
    defaultConfig: {
      apiKey: process.env.ETEBAR_SMS_API_KEY || '',
      apiUrl: process.env.ETEBAR_SMS_API_URL,
      lineNumber: process.env.ETEBAR_SMS_LINE_NUMBER,
      templateId: process.env.ETEBAR_SMS_TEMPLATE_ID,
      devMode: process.env.ETEBAR_SMS_DEV_MODE !== 'false',
    },
  })
}

if (typeof window === 'undefined') {
  initEtebarSMSConfig()
}
