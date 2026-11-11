// Bale Bot API client — login codes delivered by DM instead of SMS.
//
// Bot API is Telegram-Bot-API-compatible: https://tapi.bale.ai/bot<TOKEN>/<method>,
// token in the URL path (no Authorization header). See shaback's reference
// implementation (backend/app/services/integration/social/bale_service.py,
// read-only reference, not copied verbatim — this only needs getUpdates/
// sendMessage, not the full publisher surface) for the same base-URL shape.
//
// Everything that can leak the token (a thrown error's message, Bale's own
// error body) is scrubbed before it ever reaches a caller or a log line —
// see `redactToken`. This module itself never calls console/logger at all.

import type { MessengerBot, MessengerStartEvent } from '../types'
import { isValidPayload } from '../payload'

const DEFAULT_BASE_URL = 'https://tapi.bale.ai'
const REQUEST_TIMEOUT_MS = 10_000

export interface BaleBotConfig {
  token: string
  /** Bot's own `@username` (without the `@`), used to build deep links. */
  username: string
  /** Override for tests — points at a fake server instead of the real API. */
  baseUrl?: string
}

interface BaleChat {
  id?: unknown
}

interface BaleUser {
  id?: unknown
  username?: unknown
}

interface BaleMessage {
  text?: unknown
  chat?: BaleChat
  from?: BaleUser
}

interface BaleUpdate {
  message?: BaleMessage
}

/** Matches `/start payload` and `/start@botname payload` (Telegram-style deep links). */
const START_COMMAND = /^\/start(?:@\S+)?\s+(\S+)$/

function redactToken(message: string, token: string): string {
  return token ? message.split(token).join('[توکن]') : message
}

async function describeErrorResponse(response: Response, token: string): Promise<string> {
  const text = await response.text().catch(() => '')
  if (!text) return redactToken(`HTTP ${response.status}`, token)
  try {
    const parsed = JSON.parse(text) as { description?: unknown }
    if (typeof parsed.description === 'string' && parsed.description.length > 0) {
      return redactToken(parsed.description, token)
    }
  } catch {
    // not JSON — fall through to the raw body
  }
  // Defensive cap: never let an oversized/garbage body balloon the error message.
  return redactToken(text.slice(0, 500), token)
}

function describeException(error: unknown, token: string): string {
  if (error instanceof Error) {
    const message = error.name === 'AbortError' ? 'زمان پاسخ به پایان رسید' : error.message
    return redactToken(message, token)
  }
  return 'خطای ناشناخته'
}

class BaleBot implements MessengerBot {
  private readonly token: string
  private readonly username: string
  private readonly baseUrl: string

  constructor(config: BaleBotConfig) {
    if (!config.token) throw new Error('ربات بله: token لازم است')
    if (!config.username) throw new Error('ربات بله: username لازم است')
    this.token = config.token
    this.username = config.username.replace(/^@/, '')
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  }

  private async callMethod(method: string, body: Record<string, unknown>): Promise<unknown> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    const url = `${this.baseUrl}/bot${this.token}/${method}`

    let response: Response
    try {
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        })
      } catch (error) {
        throw new Error(`اتصال به ربات بله ناموفق بود: ${describeException(error, this.token)}`)
      }

      if (!response.ok) {
        const detail = await describeErrorResponse(response, this.token)
        throw new Error(`خطای ربات بله: ${detail}`)
      }

      let data: { ok?: unknown; result?: unknown; description?: unknown }
      try {
        data = (await response.json()) as typeof data
      } catch {
        throw new Error('خطای ربات بله: پاسخ نامعتبر از سرور')
      }

      if (!data.ok) {
        const description = typeof data.description === 'string' ? data.description : 'خطای نامشخص'
        throw new Error(`خطای ربات بله: ${redactToken(description, this.token)}`)
      }
      return data.result
    } finally {
      clearTimeout(timer)
    }
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    await this.callMethod('sendMessage', { chat_id: chatId, text })
  }

  /** `timeout: 0` — never long-polls, returns whatever is pending right away. */
  async getUpdates(offset?: number): Promise<unknown[]> {
    const body: Record<string, unknown> = { timeout: 0 }
    if (offset !== undefined) body.offset = offset
    const result = await this.callMethod('getUpdates', body)
    return Array.isArray(result) ? result : []
  }

  parseStart(update: unknown): MessengerStartEvent | null {
    const message = (update as BaleUpdate | null | undefined)?.message
    if (!message || typeof message.text !== 'string') return null

    const match = START_COMMAND.exec(message.text.trim())
    if (!match) return null

    const payload = match[1]
    if (!payload || !isValidPayload(payload)) return null

    const chatId = message.chat?.id
    if (chatId === undefined || chatId === null) return null

    const event: MessengerStartEvent = { chatId: String(chatId), payload }

    const fromId = message.from?.id
    if (typeof fromId === 'number') {
      event.from = {
        id: fromId,
        ...(typeof message.from?.username === 'string' ? { username: message.from.username } : {}),
      }
    }

    return event
  }

  deepLink(payload: string): string {
    return `https://ble.ir/${this.username}?start=${payload}`
  }
}

export function createBaleBot(config: BaleBotConfig): MessengerBot {
  return new BaleBot(config)
}
