// پیکربندی سرویس پیامک برای پنل آتیلیس
import { smsConfigManager } from '@atlas/sms';

export function initAatilisSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'aatilis',
    defaultConfig: {
      apiKey: process.env.SMS_IR_API_KEY || '',
      lineNumber: process.env.SMS_IR_LINE_NUMBER,
      devMode: process.env.NODE_ENV !== 'production',
    },
  });
}

if (typeof window === 'undefined') {
  initAatilisSMSConfig();
}
