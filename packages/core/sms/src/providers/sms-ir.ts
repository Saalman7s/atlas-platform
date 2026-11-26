// SMS.IR Provider Implementation
// Documentation: https://sms.ir

import { z } from 'zod'
import type { 
  SMSConfig, 
  SMSResponse, 
  OTPParams, 
  BulkSMSParams, 
  VerifySMSParams,
  SMSProvider 
} from '../types'

// SMS.IR API Response Types
interface SMSIRResponse {
  status: number
  message: string
  data?: unknown
}

interface VerifyResponseData {
  messageId: number
  cost: number
}

interface BulkResponseData {
  packId: string
  messageIds: Array<number | null>
  cost: number
}

// Validation schemas
const mobileSchema = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید 11 رقم و با 09 شروع شود')

export class SMSIRProvider implements SMSProvider {
  private apiKey: string
  private apiUrl: string
  private lineNumber?: string
  private defaultTemplateId?: number
  private isDevelopment: boolean

  constructor(config: SMSConfig) {
    this.apiKey = config.apiKey ?? ''
    this.apiUrl = config.apiUrl || 'https://api.sms.ir/v1'
    this.lineNumber = config.lineNumber
    this.defaultTemplateId = config.templateId ? parseInt(config.templateId) : undefined
    this.isDevelopment = config.devMode ?? (process.env.NODE_ENV === 'development')
  }

  /**
   * Send OTP using SMS.IR Verify API (template-based)
   */
  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    // Validate mobile
    const validation = mobileSchema.safeParse(params.mobile)
    if (!validation.success) {
      return {
        success: false,
        error: validation.error.issues[0].message
      }
    }

    // Development mode: log to console
    if (this.isDevelopment) {
      console.log(`[SMS.IR Dev Mode] To: ${params.mobile}`)
      console.log(`[SMS.IR Dev Mode] OTP Code: ${params.code}`)
      return { success: true, message: 'OTP logged (dev mode)' }
    }

    if (!this.defaultTemplateId) {
      return {
        success: false,
        error: 'Template ID not configured'
      }
    }

    return this.sendVerify({
      mobile: params.mobile,
      templateId: this.defaultTemplateId,
      parameters: [
        { name: 'CODE', value: params.code }
      ]
    })
  }

  /**
   * Send SMS using template (Verify API)
   */
  async sendVerify(params: VerifySMSParams): Promise<SMSResponse> {
    // Development mode: log to console (names only — never parameter values;
    // a CODE/LINK parameter can carry an OTP or a token)
    if (this.isDevelopment) {
      console.log(`[SMS.IR Dev Mode] To: ${params.mobile}`)
      console.log(`[SMS.IR Dev Mode] Template ID: ${params.templateId}`)
      console.log(`[SMS.IR Dev Mode] Parameters: ${params.parameters.map(p => p.name).join(', ')}`)
      return { success: true, message: 'Verify SMS logged (dev mode)' }
    }

    try {
      const url = `${this.apiUrl}/send/verify`
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobile: params.mobile,
          templateId: params.templateId,
          parameters: params.parameters
        }),
      })

      const data = await response.json() as SMSIRResponse

      if (response.ok && data.status === 1) {
        return { 
          success: true, 
          message: 'SMS sent successfully',
          data: data.data 
        }
      } else {
        console.error('[SMS.IR Error]', data)
        return { 
          success: false, 
          error: data.message || 'Failed to send SMS' 
        }
      }
    } catch (error) {
      console.error('[SMS.IR Exception]', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  /**
   * Send bulk SMS using SMS.IR Bulk API
   */
  async sendBulk(params: BulkSMSParams): Promise<SMSResponse> {
    // Validate mobiles
    for (const mobile of params.mobiles) {
      const validation = mobileSchema.safeParse(mobile)
      if (!validation.success) {
        return {
          success: false,
          error: `Invalid mobile number: ${mobile}`
        }
      }
    }

    // Development mode: log to console
    if (this.isDevelopment) {
      console.log(`[SMS.IR Dev Mode] To: ${params.mobiles.join(', ')}`)
      console.log(`[SMS.IR Dev Mode] Message: ${params.message}`)
      return { success: true, message: 'Bulk SMS logged (dev mode)' }
    }

    if (!this.lineNumber) {
      return {
        success: false,
        error: 'Line number not configured'
      }
    }

    try {
      const url = `${this.apiUrl}/send/bulk`
      
      const body: Record<string, unknown> = {
        lineNumber: this.lineNumber,
        messageText: params.message,
        mobiles: params.mobiles,
      }

      // Add sendDateTime if provided
      if (params.sendDateTime) {
        body.sendDateTime = params.sendDateTime
      }
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })

      const data = await response.json() as SMSIRResponse

      if (response.ok && data.status === 1) {
        return { 
          success: true, 
          message: 'Bulk SMS sent successfully',
          data: data.data 
        }
      } else {
        console.error('[SMS.IR Error]', data)
        return { 
          success: false, 
          error: data.message || 'Failed to send bulk SMS' 
        }
      }
    } catch (error) {
      console.error('[SMS.IR Exception]', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }
}
