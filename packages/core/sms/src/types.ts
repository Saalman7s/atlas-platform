// Common types for SMS integrations

export interface SMSConfig {
  apiKey: string
  apiUrl?: string
  lineNumber?: string
  templateId?: string
  devMode?: boolean
}

export interface SMSResponse {
  success: boolean
  message?: string
  error?: string
  data?: unknown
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
