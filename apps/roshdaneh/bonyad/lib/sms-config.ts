import { smsConfigManager } from '@atlas/sms'

smsConfigManager.registerApp({
  appName: 'bonyad-roshd',
  defaultConfig: {
    provider: 'bale-safir',
    apiKey: process.env.BONYAD_ROSHD_BALE_API_ACCESS_KEY || '',
    botId: process.env.BONYAD_ROSHD_BALE_BOT_ID,
    apiUrl: process.env.BONYAD_ROSHD_BALE_API_URL || undefined,
    devMode: process.env.BONYAD_ROSHD_SMS_DEV_MODE === 'true' && process.env.NODE_ENV !== 'production',
  },
})
