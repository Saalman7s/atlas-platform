// MeliPayamak Provider Implementation
// Documentation: docs/core/integrations/melipayamak/MELIPAYAMAK.md

import { z } from 'zod'
import type {
  SMSConfig,
  SMSResponse,
  OTPParams,
  BulkSMSParams,
  VerifySMSParams,
  SMSProvider
} from '../types'

// MeliPayamak REST API Response
interface MeliPayamakResponse {
  RetStatus: number
  StrRetStatus: string
  Value?: string
}

// Validation schemas
const mobileSchema = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید 11 رقم و با 09 شروع شود')

export class MeliPayamakProvider implements SMSProvider {
  private username: string
  private password: string
  private apiUrl: string
  private lineNumber?: string
  private defaultBodyId?: number
  private isDevelopment: boolean

  constructor(config: SMSConfig) {
    // apiKey holds "username:password" for this provider
    const [username, password] = (config.apiKey ?? '').split(':')
    this.username = username ?? ''
    this.password = password ?? ''
    this.apiUrl = config.apiUrl || 'https://rest.payamak-panel.com/api/SendSMS'
    this.lineNumber = config.lineNumber
    this.defaultBodyId = config.templateId ? parseInt(config.templateId) : undefined
    this.isDevelopment = config.devMode ?? (process.env.NODE_ENV === 'development')
  }

  private async request(method: string, params: Record<string, unknown>): Promise<MeliPayamakResponse> {
    const url = `${this.apiUrl}/${method}`

    const body = new URLSearchParams({
      username: this.username,
      password: this.password,
      ...Object.fromEntries(
        Object.entries(params).map(([key, value]) => [key, String(value)])
      ),
    })

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      },
      body: body.toString(),
    })

    return response.json() as Promise<MeliPayamakResponse>
  }

  /**
   * Send OTP using MeliPayamak's pattern-based (BaseServiceNumber) API
   */
  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    const validation = mobileSchema.safeParse(params.mobile)
    if (!validation.success) {
      return {
        success: false,
        error: validation.error.issues[0].message
      }
    }

    if (this.isDevelopment) {
      console.log(`[MeliPayamak Dev Mode] To: ${params.mobile}`)
      console.log(`[MeliPayamak Dev Mode] OTP Code: ${params.code}`)
      return { success: true, message: 'OTP logged (dev mode)' }
    }

    if (!this.defaultBodyId) {
      return {
        success: false,
        error: 'Body ID (template) not configured'
      }
    }

    return this.sendVerify({
      mobile: params.mobile,
      templateId: this.defaultBodyId,
      parameters: [
        { name: 'CODE', value: params.code }
      ]
    })
  }

  /**
   * Send SMS using pattern (BaseServiceNumber API)
   * Note: MeliPayamak only supports a single recipient per pattern-based send,
   * and template variables are matched positionally (joined with ';').
   */
  async sendVerify(params: VerifySMSParams): Promise<SMSResponse> {
    // Development mode: log to console (names only — never parameter values;
    // a CODE/LINK parameter can carry an OTP or a token)
    if (this.isDevelopment) {
      console.log(`[MeliPayamak Dev Mode] To: ${params.mobile}`)
      console.log(`[MeliPayamak Dev Mode] Template ID: ${params.templateId}`)
      console.log(`[MeliPayamak Dev Mode] Parameters: ${params.parameters.map(p => p.name).join(', ')}`)
      return { success: true, message: 'Verify SMS logged (dev mode)' }
    }

    try {
      const text = params.parameters.map(p => p.value).join(';')

      const data = await this.request('BaseServiceNumber', {
        bodyId: params.templateId,
        to: params.mobile,
        text,
      })

      if (data.RetStatus === 1) {
        return {
          success: true,
          message: 'SMS sent successfully',
          data: { recId: data.Value }
        }
      } else {
        console.error('[MeliPayamak Error]', data)
        return {
          success: false,
          error: data.StrRetStatus || 'Failed to send SMS'
        }
      }
    } catch (error) {
      console.error('[MeliPayamak Exception]', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Send bulk SMS using MeliPayamak's SendSMS API (multiple recipients, comma separated)
   */
  async sendBulk(params: BulkSMSParams): Promise<SMSResponse> {
    for (const mobile of params.mobiles) {
      const validation = mobileSchema.safeParse(mobile)
      if (!validation.success) {
        return {
          success: false,
          error: `Invalid mobile number: ${mobile}`
        }
      }
    }

    if (this.isDevelopment) {
      console.log(`[MeliPayamak Dev Mode] To: ${params.mobiles.join(', ')}`)
      console.log(`[MeliPayamak Dev Mode] Message: ${params.message}`)
      return { success: true, message: 'Bulk SMS logged (dev mode)' }
    }

    if (!this.lineNumber) {
      return {
        success: false,
        error: 'Line number not configured'
      }
    }

    try {
      const data = await this.request('SendSMS', {
        to: params.mobiles.join(','),
        from: this.lineNumber,
        text: params.message,
        isFlash: false,
      })

      if (data.RetStatus === 1) {
        return {
          success: true,
          message: 'Bulk SMS sent successfully',
          data: { recId: data.Value }
        }
      } else {
        console.error('[MeliPayamak Error]', data)
        return {
          success: false,
          error: data.StrRetStatus || 'Failed to send bulk SMS'
        }
      }
    } catch (error) {
      console.error('[MeliPayamak Exception]', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Get current account credit
   */
  async getCredit(): Promise<SMSResponse> {
    try {
      const data = await this.request('GetCredit', {})

      if (data.RetStatus === 1) {
        return { success: true, data: data.Value }
      }
      return { success: false, error: data.StrRetStatus || 'Failed to get credit' }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}
