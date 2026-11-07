// The JSON shapes this page reads from `app/api/chat/**` (card ۹, extended
// additively by card ۱۸). Declared here rather than imported from Prisma so
// the client bundle never pulls a server type, and so a field card ۱۸ adds
// later is an optional field here, not a build break.
import type { ChatApiError } from '@/lib/ai/errors'

export type ChatMessageStatusValue = 'STREAMING' | 'DONE' | 'ERROR'
export type ChatRoleValue = 'USER' | 'ASSISTANT' | 'TOOL'

/** One row of `GET /api/chat`. `model` is the conversation's station. */
export interface ConversationSummary {
  id: string
  title: string | null
  route: string
  model: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  /** Card ۵۰ — present only on the detail response (`GET /api/chat/[id]`),
   * which returns the full Prisma row; the list endpoint omits these columns. */
  consoleStation?: string | null
  consoleShortId?: string | null
  /** Card ۶۶ / card ۶۹ (موازی): نمونه‌ی کنسولی که این گفتگو به آن چسبیده.
   * `null` یعنی سشنی چسبیده نشده یا از نمونه‌ی پیش‌فرض است (backward-compat).
   * کارت ۶۹ این فیلد را در `ChatConversation` می‌سازد؛ این ایجا mirror ی سمتِ
   * کلاینت است — از Prisma import نمی‌شود. */
  consoleInstance?: string | null
}

export interface ChatMessageRow {
  id: string
  conversationId: string
  role: ChatRoleValue
  content: string
  status: ChatMessageStatusValue
  events: unknown
  inputTokens: number
  outputTokens: number
  createdAt: string
}

/** `GET /api/chat/[id]` — `viewerIsOwner` drives چ‌ت۲'s read-only mode. */
export interface ConversationDetail {
  conversation: ConversationSummary
  messages: ChatMessageRow[]
  viewerIsOwner: boolean
}

/**
 * `GET /api/chat/stations` (card ۱۸; extended by card ۲۶ to also carry
 * `ollamaModels` in the same response, same shape — one network round
 * trip for the whole picker). A 404, a non-JSON body or an empty list all
 * mean "no picker entries" for that group.
 */
export interface Station {
  id: string
  label: string
}

export function isChatApiError(value: unknown): value is ChatApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { error?: unknown }).error === 'string'
  )
}

/**
 * `ChatMessage.events` as the API persists it (`messages/route.ts`):
 * `{ toolEvents: AiHubEvent[], error?: { message, code }, station?: string }`.
 * Parsed defensively — it is a `Json?` column, so anything may be in there.
 *
 * Card 42 (row 3): `station` is the real station that answered (after any
 * pool failover), written by `messages/route.ts`'s `persistAssistantMessage`.
 * Missing on older rows and on non-pool calls — always treated as optional.
 *
 * Card ۵۰: `console` is present when `persistConsoleBridgeMessage` wrote this
 * row — it carries the originating session info so `message-bubble.tsx` can
 * show "از سشن … روی ایستگاه …" and suppress the gateway-charge counter.
 */
export interface ParsedMessageEvents {
  toolEvents: { name: string; data?: unknown }[]
  error: { message?: string | null; code?: string | null } | null
  /** The station that actually answered this assistant reply, if available. */
  station: string | null
  /** Present when the reply came from a console session, not the AI gateway. */
  console: { station: string; short: string; wokenFirst: boolean } | null
}

export function parseMessageEvents(events: unknown): ParsedMessageEvents {
  const empty: ParsedMessageEvents = { toolEvents: [], error: null, station: null, console: null }
  if (typeof events !== 'object' || events === null) return empty
  const raw = events as Record<string, unknown>
  const toolEvents = Array.isArray(raw.toolEvents)
    ? raw.toolEvents
        .filter((e): e is Record<string, unknown> => typeof e === 'object' && e !== null)
        .map((e) => ({ name: typeof e.name === 'string' ? e.name : 'tool', data: e.data }))
    : []
  const error =
    typeof raw.error === 'object' && raw.error !== null
      ? {
          message: typeof (raw.error as Record<string, unknown>).message === 'string'
            ? ((raw.error as Record<string, unknown>).message as string)
            : null,
          code: typeof (raw.error as Record<string, unknown>).code === 'string'
            ? ((raw.error as Record<string, unknown>).code as string)
            : typeof (raw.error as Record<string, unknown>).error === 'string'
              ? ((raw.error as Record<string, unknown>).error as string)
              : null,
        }
      : null
  const station = typeof raw.station === 'string' && raw.station.length > 0 ? raw.station : null
  // Card ۵۰: `events.console` block written by `persistConsoleBridgeMessage`.
  const rawConsole =
    typeof raw.console === 'object' && raw.console !== null ? (raw.console as Record<string, unknown>) : null
  const console_ =
    rawConsole && typeof rawConsole.station === 'string' && typeof rawConsole.short === 'string'
      ? {
          station: rawConsole.station,
          short: rawConsole.short,
          wokenFirst: rawConsole.wokenFirst === true,
        }
      : null
  return { toolEvents, error, station, console: console_ }
}
