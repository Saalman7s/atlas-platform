// Bale → SMS OTP fallback chain.
// Try the Bale Safir provider first (cheaper); if it is missing or fails,
// fall back to a regular SMS provider so the user still gets the code.

import type { OTPParams, SMSProvider } from './types'

export interface OtpFallbackParams {
  /** Usually a BaleSafirProvider instance. Omit or leave undefined to skip straight to fallback. */
  primary?: SMSProvider | null
  /** Usually an SMS.IR / MeliPayamak provider instance. */
  fallback?: SMSProvider | null
  mobile: OTPParams['mobile']
  code: OTPParams['code']
}

export interface OtpFallbackResult {
  success: boolean
  channel: 'bale' | 'sms' | null
  error?: string
}

/**
 * Send an OTP through `primary` (Bale) first; on any failure or absence,
 * retry through `fallback` (SMS). Never throws — provider failures surface
 * as `{ success: false }`.
 */
export async function sendOtpWithFallback(params: OtpFallbackParams): Promise<OtpFallbackResult> {
  const { primary, fallback, mobile, code } = params
  let primaryError: string | undefined

  if (primary) {
    const result = await primary.sendOTP({ mobile, code })
    if (result.success) {
      return { success: true, channel: 'bale' }
    }
    primaryError = result.error
  }

  if (fallback) {
    const result = await fallback.sendOTP({ mobile, code })
    if (result.success) {
      return { success: true, channel: 'sms' }
    }
    return { success: false, channel: null, error: result.error ?? primaryError }
  }

  return {
    success: false,
    channel: null,
    error: primaryError ?? 'هیچ ارائه‌دهنده‌ی پیامکی در دسترس نیست',
  }
}
