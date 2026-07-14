// سرویس پیامک پنل آتیلیس — با استفاده از @atlas/sms (SMS.ir)
import { createAppSMSProvider } from '@atlas/sms';
import type { SMSResponse } from '@atlas/sms';
import './sms-config';

let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null;

function getProvider() {
  if (!cachedProvider) {
    cachedProvider = createAppSMSProvider('aatilis');
  }
  return cachedProvider;
}

export async function sendSMS(mobile: string, message: string): Promise<SMSResponse> {
  const provider = getProvider();
  if (!provider) {
    return { success: false, error: 'سرویس پیامک تنظیم نشده — SMS_IR_API_KEY را بررسی کنید' };
  }
  return provider.sendBulk({ mobiles: [mobile], message });
}
