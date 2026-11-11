// Bale Safir OTP Provider — «سفیر بله»
// Docs: https://safir.bale.ai/api/v2
// Ported from the reference Python implementation (shaback
// backend/app/services/integration/social/bale/bale_safir.py): OAuth2
// client-credentials auth, then a Bearer-authenticated send_otp call.
// Only sendOTP is real — this is an OTP channel, not a general SMS gateway.

import type {
  SMSConfig,
  SMSResponse,
  OTPParams,
  BulkSMSParams,
  VerifySMSParams,
  SMSProvider,
} from '../types'

const DEFAULT_BASE_URL = 'https://safir.bale.ai/api/v2'
const REQUEST_TIMEOUT_MS = 10_000
// Expire the cached token 60s before the server says it actually does, so a
// request never races a token that is about to lapse.
const TOKEN_EXPIRY_SAFETY_MARGIN_S = 60
const NOT_SUPPORTED: SMSResponse = { success: false, error: 'پشتیبانی نمی‌شود' }

interface BaleTokenResponse {
  access_token?: unknown
  expires_in?: unknown
}

interface BaleSendOtpResponse {
  balance?: unknown
}

interface CachedToken {
  token: string
  expiresAt: number
}

/** `09…`, `+98…`, `0098…` → `98…`, the shape safir.bale.ai expects. */
export function normalizeMobile(raw: string): string {
  let phone = raw.replace(/[+\s-]/g, '')
  if (phone.startsWith('0098')) {
    phone = phone.slice(2)
  } else if (phone.startsWith('09')) {
    phone = '98' + phone.slice(1)
  }
  return phone
}

async function describeErrorResponse(response: Response): Promise<string> {
  const text = await response.text().catch(() => '')
  if (!text) return `HTTP ${response.status}`
  try {
    const parsed = JSON.parse(text) as { message?: unknown }
    if (typeof parsed.message === 'string' && parsed.message.length > 0) {
      return parsed.message
    }
  } catch {
    // not JSON — fall through to the raw body
  }
  // Defensive cap: never let an oversized/garbage body balloon the error message.
  return text.slice(0, 500)
}

function describeException(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'AbortError') return 'زمان پاسخ به پایان رسید'
    return error.message
  }
  return 'خطای ناشناخته'
}

export class BaleSafirProvider implements SMSProvider {
  private readonly clientId: string
  private readonly clientSecret: string
  private readonly baseUrl: string
  private cachedToken: CachedToken | null = null

  constructor(config: SMSConfig) {
    if (!config.clientId || !config.clientSecret) {
      throw new Error('سفیر بله: clientId و clientSecret لازم است')
    }
    this.clientId = config.clientId
    this.clientSecret = config.clientSecret
    // apiUrl doubles as the Safir base URL override — used by tests/checks to
    // point at a fake server instead of the real https://safir.bale.ai.
    this.baseUrl = (config.apiUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    try {
      return await fetch(url, { ...init, signal: controller.signal })
    } finally {
      clearTimeout(timer)
    }
  }

  /** Best-effort read of `balance` from a successful send_otp body; never throws. */
  private async parseBalance(response: Response): Promise<number | undefined> {
    try {
      const data = (await response.json()) as BaleSendOtpResponse
      return typeof data.balance === 'number' ? data.balance : undefined
    } catch {
      return undefined
    }
  }

  private async getAccessToken(): Promise<{ token: string } | { error: string }> {
    const now = Date.now()
    if (this.cachedToken && this.cachedToken.expiresAt > now) {
      return { token: this.cachedToken.token }
    }

    try {
      const body = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        scope: 'read',
      })

      const response = await this.fetchWithTimeout(`${this.baseUrl}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      })

      if (!response.ok) {
        const detail = await describeErrorResponse(response)
        return { error: `دریافت توکن سفیر بله ناموفق بود: ${detail}` }
      }

      const data = (await response.json()) as BaleTokenResponse
      if (typeof data.access_token !== 'string' || !data.access_token) {
        return { error: 'دریافت توکن سفیر بله ناموفق بود: پاسخ نامعتبر از سرور' }
      }

      const expiresInRaw = typeof data.expires_in === 'number' ? data.expires_in : 0
      const ttlSeconds = Math.max(0, expiresInRaw - TOKEN_EXPIRY_SAFETY_MARGIN_S)
      this.cachedToken = { token: data.access_token, expiresAt: now + ttlSeconds * 1000 }
      return { token: data.access_token }
    } catch (error) {
      return { error: `اتصال به سفیر بله برای دریافت توکن ناموفق بود: ${describeException(error)}` }
    }
  }

  /** Only real method on this provider — sends an OTP via Bale Safir. */
  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    const tokenResult = await this.getAccessToken()
    if ('error' in tokenResult) {
      return { success: false, error: tokenResult.error }
    }

    const otp = Number(params.code)
    if (!Number.isFinite(otp)) {
      return { success: false, error: 'کد یکبار مصرف باید عددی باشد' }
    }

    const phone = normalizeMobile(params.mobile)

    try {
      const response = await this.fetchWithTimeout(`${this.baseUrl}/send_otp`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenResult.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone, otp }),
      })

      if (response.ok) {
        // The balance is the only evidence we have of what a send actually
        // costs — surface it when safir.bale.ai sends one back, but never
        // fail the send over a malformed/missing body.
        const balance = await this.parseBalance(response)
        return {
          success: true,
          message: 'پیامک سفیر بله با موفقیت ارسال شد',
          ...(balance !== undefined ? { balance } : {}),
        }
      }

      const detail = await describeErrorResponse(response)
      return { success: false, error: `ارسال پیامک سفیر بله ناموفق بود: ${detail}` }
    } catch (error) {
      return { success: false, error: `اتصال به سفیر بله ناموفق بود: ${describeException(error)}` }
    }
  }

  async sendBulk(_params: BulkSMSParams): Promise<SMSResponse> {
    return NOT_SUPPORTED
  }

  async sendVerify(_params: VerifySMSParams): Promise<SMSResponse> {
    return NOT_SUPPORTED
  }
}
