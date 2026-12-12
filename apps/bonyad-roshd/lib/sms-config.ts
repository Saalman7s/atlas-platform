import { smsConfigManager } from '@atlas/sms'

smsConfigManager.registerApp({
  appName: 'bonyad-roshd',
  defaultConfig: {
    apiKey: process.env.BONYAD_ROSHD_SMS_API_KEY || '',
    apiUrl: process.env.BONYAD_ROSHD_SMS_API_URL,
    lineNumber: process.env.BONYAD_ROSHD_SMS_LINE_NUMBER,
    templateId: process.env.BONYAD_ROSHD_SMS_TEMPLATE_ID,
    devMode: process.env.BONYAD_ROSHD_SMS_DEV_MODE !== 'false' && process.env.NODE_ENV !== 'production',
  },
})
