// lib/ai/errors.ts — the typed error union every app/api/chat/** route
// returns as plain JSON instead of a 500 or a broken stream. Card 10's UI
// renders the Persian message per `error` code; the strings themselves are
// card 10's job, not this one's (`CHAT_GATEWAY_PLAN.md` §۳ چ۲).
export type ChatApiErrorCode =
  // app-level, decided before any gateway call
  | 'no_workspace' // session user has no Membership (e.g. a PlatformAdmin)
  | 'bad_request' // invalid/missing body field
  | 'not_found' // conversation doesn't exist, or isn't visible to this user (چ‌ت۲)
  | 'read_only' // conversation IS visible (admin/owner role) but this user may not send to it
  | 'ai_not_configured' // workspace has no WorkspaceAiTenantLink yet
  // passed through from the gateway, `AiHubClient`-mapped
  | 'quota_exceeded' // 402
  | 'route_not_allowed' // 403
  | 'route_concurrency_limit' // 429
  | 'provider_error' // 502
  | 'gateway_unauthorized' // 401 — our own stored tenant token was rejected

export interface ChatApiError {
  error: ChatApiErrorCode
  status: number
  message?: string
  quota?: unknown
  requestId?: string
}

export function chatApiError(
  error: ChatApiErrorCode,
  status: number,
  extra?: { message?: string; quota?: unknown; requestId?: string },
): ChatApiError {
  return { error, status, ...extra }
}
