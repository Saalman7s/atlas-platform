// Common types for SMS integrations

export interface SMSConfig {
  /**
   * Optional because the Bale Safir v3 mode (apiKey + botId, no OAuth) does
   * not need it in the shared shape the way sms-ir/melipayamak do — those
   * two providers still require it at runtime and throw if it is missing.
   */
  apiKey?: string
  apiUrl?: string
  lineNumber?: string
  templateId?: string
  devMode?: boolean
  /** Bale Safir v2 OAuth client id (bale-safir provider only). */
  clientId?: string
  /** Bale Safir v2 OAuth client secret (bale-safir provider only). */
  clientSecret?: string
  /** Bale Safir v3 bot id, used together with `apiKey` as the `api-access-key` (bale-safir provider only). */
  botId?: number | string
  /** Which provider this config targets. Defaults to 'sms-ir' when omitted, for backward compatibility. */
  provider?: 'sms-ir' | 'melipayamak' | 'kavenegar' | 'custom' | 'bale-safir'
}

export interface SMSResponse {
  success: boolean
  message?: string
  error?: string
  data?: unknown
  /** Remaining Bale Safir account balance, when the provider's response included one. Evidence of per-send cost. */
  balance?: number
}

export interface OTPParams {
  mobile: string
  code: string
}

export interface BulkSMSParams {
  mobiles: string[]
  message: string
  sendDateTime?: number // Unix timestamp
}

export interface VerifySMSParams {
  mobile: string
  templateId: number
  parameters: Array<{ name: string; value: string }>
}

export interface SMSProvider {
  sendOTP(params: OTPParams): Promise<SMSResponse>
  sendBulk(params: BulkSMSParams): Promise<SMSResponse>
  sendVerify?(params: VerifySMSParams): Promise<SMSResponse>
}
