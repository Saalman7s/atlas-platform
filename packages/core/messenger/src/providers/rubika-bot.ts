// Rubika Bot API client — login codes delivered by DM, dedicated bot `@AiOrgBot`.
//
// Bot API v3: `POST https://botapi.rubika.ir/v3/<TOKEN>/<method>` (JSON body,
// token in the URL path, no Authorization header). Docs read live from
// https://rubika.ir/botapi (intro), https://rubika.ir/botapi/methods
// (getMe/sendMessage/getUpdates) and https://rubika.ir/botapi/models
// (Update/Message/AuxData/Bot), 1405/08/22 — the site has no versioned
// snapshot to pin a date against, so this comment is the version record.
// Confirmed live against the real `@AiOrgBot` token (getMe + getUpdates,
// read-only, card 11's own constraint):
//   - Response envelope is `{ status: "OK", data: {...} }` on success; on
//     failure `status` is something else (e.g. `"INVALID_INPUT"`) and
//     `data` is absent — unlike Bale's `{ ok, result, description }`.
//   - `getMe` → `data.bot` with `bot_id`, `bot_title`, `username`,
//     `share_url` (`https://rubika.ir/AiOrgBot`, no query string — just the
//     bot's own share link, not a deep link).
//   - `getUpdates` with no pending updates → `data.updates: []`, no
//     `next_offset_id` key at all.
//
// Link decision (card 11 `must`): Rubika DOES support a start payload, not
// just a bare "Start" press. The official Models page documents
// `Message.aux_data.start_id`: "شناسه‌ی شروع تعامل کاربر با بات که در صورت
// ورود کاربر از طریق لینک دارای پارامتر st مقداردهی می‌شود" — i.e. it is set
// to whatever value a `?st=<value>` query parameter on the bot's chat link
// carried, and is readable both from webhooks and from `getUpdates`. So the
// deep link is `https://rubika.ir/<username>?st=<payload>` — same shape as
// Bale's `?start=<payload>`, just Rubika's own query-param name (`st`, not
// `start`; `share_url` above confirms `rubika.ir/<username>` is the base
// link). `parseStart` below also accepts a bare `/start <payload>` command
// and a plain message whose text *is* the payload, in case a user types it
// instead of tapping the link-triggered "Start" button — belt and braces,
// since nothing in the docs rules either out and both are nearly free to
// support.
//
// Everything that can leak the token is scrubbed before it reaches a caller
// or a log line — see `redactToken`. This module never calls console/logger.

import type { MessengerBot, MessengerStartEvent } from '../types'
import { isValidPayload, START_COMMAND } from '../payload'

const DEFAULT_BASE_URL = 'https://botapi.rubika.ir'
const REQUEST_TIMEOUT_MS = 10_000

export interface RubikaBotConfig {
  token: string
  /** Bot's own `@username` (without the `@`), used to build deep links. */
  username: string
  /** Override for tests — points at a fake server instead of the real API. */
  baseUrl?: string
}

interface RubikaAuxData {
  start_id?: unknown
}

interface RubikaMessage {
  text?: unknown
  sender_id?: unknown
  aux_data?: RubikaAuxData
}

interface RubikaUpdate {
  chat_id?: unknown
  new_message?: RubikaMessage
}

interface RubikaGetUpdatesResult {
  updates?: unknown
  next_offset_id?: unknown
}

function redactToken(message: string, token: string): string {
  return token ? message.split(token).join('[توکن]') : message
}

function describeException(error: unknown, token: string): string {
  if (error instanceof Error) {
    const message = error.name === 'AbortError' ? 'زمان پاسخ به پایان رسید' : error.message
    return redactToken(message, token)
  }
  return 'خطای ناشناخته'
}

class RubikaBot implements MessengerBot<string> {
  private readonly token: string
  private readonly username: string
  private readonly baseUrl: string
  /** `next_offset_id` from the most recent `getUpdates` call — see `MessengerBot.nextCursor`. */
  private lastNextOffsetId: string | undefined

  constructor(config: RubikaBotConfig) {
    if (!config.token) throw new Error('ربات روبیکا: token لازم است')
    if (!config.username) throw new Error('ربات روبیکا: username لازم است')
    this.token = config.token
    this.username = config.username.replace(/^@/, '')
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  }

  private async callMethod(method: string, body: Record<string, unknown>): Promise<unknown> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    const url = `${this.baseUrl}/v3/${this.token}/${method}`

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
        throw new Error(`اتصال به ربات روبیکا ناموفق بود: ${describeException(error, this.token)}`)
      }

      let text: string
      try {
        text = await response.text()
      } catch {
        throw new Error('خطای ربات روبیکا: پاسخ نامعتبر از سرور')
      }

      if (!response.ok) {
        const detail = text ? redactToken(text.slice(0, 500), this.token) : `HTTP ${response.status}`
        throw new Error(`خطای ربات روبیکا: ${detail}`)
      }

      let parsed: { status?: unknown; data?: unknown }
      try {
        parsed = text ? (JSON.parse(text) as typeof parsed) : {}
      } catch {
        throw new Error('خطای ربات روبیکا: پاسخ نامعتبر از سرور')
      }

      if (parsed.status !== 'OK') {
        const status = typeof parsed.status === 'string' && parsed.status.length > 0 ? parsed.status : 'نامشخص'
        throw new Error(`خطای ربات روبیکا: ${redactToken(status, this.token)}`)
      }
      return parsed.data
    } finally {
      clearTimeout(timer)
    }
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    await this.callMethod('sendMessage', { chat_id: chatId, text })
  }

  /** `offset`: previous call's `next_offset_id` (`nextCursor()`), opaque — Rubika's own pagination cursor, not a Bale-style numeric id. */
  async getUpdates(offset?: string): Promise<unknown[]> {
    const body: Record<string, unknown> = {}
    if (offset !== undefined) body.offset_id = offset
    const result = (await this.callMethod('getUpdates', body)) as RubikaGetUpdatesResult | undefined
    this.lastNextOffsetId = typeof result?.next_offset_id === 'string' ? result.next_offset_id : undefined
    return Array.isArray(result?.updates) ? result.updates : []
  }

  /** The `next_offset_id` from the most recent `getUpdates` call — pass it as the next call's `offset`. */
  nextCursor(): string | undefined {
    return this.lastNextOffsetId
  }

  parseStart(update: unknown): MessengerStartEvent | null {
    const rubikaUpdate = update as RubikaUpdate | null | undefined
    const chatId = rubikaUpdate?.chat_id
    if (chatId === undefined || chatId === null) return null

    const message = rubikaUpdate?.new_message
    if (!message) return null

    const payload = this.extractPayload(message)
    if (!payload) return null

    const event: MessengerStartEvent = { chatId: String(chatId), payload }

    const senderId = message.sender_id
    const numericId =
      typeof senderId === 'number' ? senderId : typeof senderId === 'string' ? Number(senderId) : NaN
    if (Number.isFinite(numericId)) {
      event.from = { id: numericId }
    }

    return event
  }

  /**
   * Three ways a `/start`-equivalent payload can arrive, checked in order of
   * how official/likely each is:
   * 1. `aux_data.start_id` — set by Rubika itself from the link's `?st=` param.
   * 2. `/start <payload>` typed as a literal command (Telegram/Bale-style).
   * 3. The message text *is* the payload verbatim (short-code flow).
   */
  private extractPayload(message: RubikaMessage): string | null {
    const startId = message.aux_data?.start_id
    if (typeof startId === 'string' && isValidPayload(startId)) return startId

    if (typeof message.text !== 'string') return null
    const trimmed = message.text.trim()

    const match = START_COMMAND.exec(trimmed)
    if (match && isValidPayload(match[1])) return match[1]

    if (isValidPayload(trimmed)) return trimmed

    return null
  }

  deepLink(payload: string): string {
    return `https://rubika.ir/${this.username}?st=${payload}`
  }
}

export function createRubikaBot(config: RubikaBotConfig): MessengerBot<string> {
  return new RubikaBot(config)
}
