// سرویس پیامک اعتبار (etebar) — با استفاده از @atlas/sms
import { createAppSMSProvider } from '@atlas/sms'
import type { SMSResponse } from '@atlas/sms'
import './sms-config'

let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null

function getProvider() {
  if (!cachedProvider) {
    cachedProvider = createAppSMSProvider('etebar')
  }
  return cachedProvider
}

export async function sendOTPSMS(mobile: string, code: string): Promise<SMSResponse> {
  const provider = getProvider()
  if (!provider) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده — ETEBAR_SMS_API_KEY را بررسی کنید' }
  }
  return provider.sendOTP({ mobile, code })
}
