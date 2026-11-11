// Common types for SMS integrations

export interface SMSConfig {
  apiKey: string
  apiUrl?: string
  lineNumber?: string
  templateId?: string
  devMode?: boolean
  /** Bale Safir OAuth client id (bale-safir provider only). */
  clientId?: string
  /** Bale Safir OAuth client secret (bale-safir provider only). */
  clientSecret?: string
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
