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
 * `{ toolEvents: AiHubEvent[], error?: { message, code } }`. Parsed
 * defensively — it is a `Json?` column, so anything may be in there.
 */
export interface ParsedMessageEvents {
  toolEvents: { name: string; data?: unknown }[]
  error: { message?: string | null; code?: string | null } | null
}

export function parseMessageEvents(events: unknown): ParsedMessageEvents {
  const empty: ParsedMessageEvents = { toolEvents: [], error: null }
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
  return { toolEvents, error }
}
