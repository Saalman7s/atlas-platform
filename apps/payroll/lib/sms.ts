// SMS Service for Payroll App
// Uses @atlas/sms package with config manager

import { createAppSMSProvider } from '@atlas/sms'
import type { SMSResponse } from '@atlas/sms'
import './sms-config' // Initialize config

// Get provider (singleton pattern)
let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null

function getProvider() {
  if (!cachedProvider) {
    cachedProvider = createAppSMSProvider('payroll')
  }
  return cachedProvider
}

/**
 * Send OTP using SMS.IR Verify API (template-based)
 * @param mobile - Mobile number (09xxxxxxxxx format)
 * @param code - 6-digit OTP code
 * @returns Promise<SMSResponse>
 */
export async function sendOTPSMS(mobile: string, code: string): Promise<SMSResponse> {
  const provider = getProvider()
  if (!provider) {
    return {
      success: false,
      error: 'SMS provider not configured. Please check SMS_API_KEY in environment variables.'
    }
  }

  return provider.sendOTP({ mobile, code })
}

/**
 * Send bulk SMS using SMS.IR Bulk API
 * @param mobiles - Array of mobile numbers
 * @param message - SMS text content
 * @returns Promise<SMSResponse>
 */
export async function sendBulkSMS(mobiles: string[], message: string): Promise<SMSResponse> {
  const provider = getProvider()
  if (!provider) {
    return {
      success: false,
      error: 'SMS provider not configured. Please check SMS_API_KEY and SMS_LINE_NUMBER.'
    }
  }

  return provider.sendBulk({ mobiles, message })
}

/**
 * Send scheduled bulk SMS
 * @param mobiles - Array of mobile numbers
 * @param message - SMS text content
 * @param sendDateTime - Unix timestamp for scheduled sending
 * @returns Promise<SMSResponse>
 */
export async function sendScheduledSMS(
  mobiles: string[], 
  message: string, 
  sendDateTime: number
): Promise<SMSResponse> {
  const provider = getProvider()
  if (!provider) {
    return {
      success: false,
      error: 'SMS provider not configured.'
    }
  }

  return provider.sendBulk({ mobiles, message, sendDateTime })
}
