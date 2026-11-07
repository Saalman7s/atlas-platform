// lib/ai/hub-client.ts — the ONLY place in this app that talks to the
// ai-hub gateway (`services/ai-print-api`, card ۵/۴/۱۰). Per
// `CHAT_GATEWAY_PLAN.md` §۱'s module table: this app "sees no model key,
// ever" and does not choose a route, it only requests one. No provider SDK
// is imported here, and none ever should be — if a feature here seems to
// need one, the gateway is being bypassed.
//
// `AI_HUB_BASE_URL` is env and may point at an internal/on-prem host
// (ت۱۲, `CHAT_GATEWAY_PLAN.md` §۴ trap ۹) — never hard-coded.
import { AiRoute } from '@/lib/db'
import { ChatApiErrorCode, chatApiError, type ChatApiError } from './errors'

export type HubResult<T> = { ok: true; value: T } | { ok: false; error: ChatApiError }

export interface HubHeaders {
  token: string
  /** smart-org `Workspace.id` — `X-Atlas-Workspace` per
   * `data-model-extraction.md` §۸-۴ ("همان externalWorkspaceId"). */
  workspaceId: string
  /** The logged-in user's id — `X-Atlas-Subject`, additive header from
   * card ۴ (`SMO-M7`'s ۱۴۰۵/۰۷/۲۱ note on this card): without it every
   * call silently falls back to the workspace-default grant instead of a
   * per-user one, which is a wrong answer, not an error — so this is never
   * omitted. */
  subjectRef: string
}

function baseUrl(): string {
  const url = process.env.AI_HUB_BASE_URL
  if (!url) {
    throw new Error('lib/ai/hub-client: AI_HUB_BASE_URL تنظیم نشده است.')
  }
  return url.replace(/\/+$/, '')
}

function commonHeaders(h: HubHeaders): Record<string, string> {
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${h.token}`,
    'x-atlas-app': 'smart-org',
    'x-atlas-workspace': h.workspaceId,
    'x-atlas-subject': h.subjectRef,
  }
}

/** Maps a non-200 gateway response (always plain JSON, never SSE — see
 * `chat.service.ts`'s doc comment on when `Content-Type: text/event-stream`
 * actually commits) to this app's typed error union. */
async function mapGatewayError(res: Response): Promise<ChatApiError> {
  const body = (await res.json().catch(() => null)) as { error?: string; quota?: unknown; requestId?: string; reason?: string; message?: string } | null
  const message = body?.reason ?? body?.message
  const requestId = body?.requestId
  const quota = body?.quota
  let code: ChatApiErrorCode
  switch (res.status) {
    case 401:
      code = 'gateway_unauthorized'
      break
    case 402:
      code = 'quota_exceeded'
      break
    case 403:
      code = 'route_not_allowed'
      break
    case 429:
      code = 'route_concurrency_limit'
      break
    default:
      code = 'provider_error'
  }
  return chatApiError(code, res.status, { message, quota, requestId })
}

/**
 * Resolves which route a (workspace, user) would get — WITHOUT consuming
 * anything. There is no dedicated "resolve route" endpoint on the gateway
 * (`POST /v1/chat` has no `estimateOnly`, deliberately — a streamed answer
 * has no "price only" mode); `POST /v1/generate` with `estimateOnly: true`
 * is the one gateway call that resolves a route AND writes no
 * `UsageRecord` (`generate.service.ts`'s `idempotencyKey && !body.estimateOnly`
 * guard skips the replay path entirely, and `handleEstimate` never calls
 * `metering.chargeSuccess`/`recordFailure`), so it is reused here as the
 * conversation-creation-time route lookup `ChatConversation.route` needs
 * before any row can be inserted (the column is a required enum, not
 * nullable). This is a deliberate reuse of an existing, side-effect-free
 * gateway contract rather than a new one-off endpoint — flagged in this
 * card's report for the gateway owner to consider formalising as a named
 * `resolve` operation if a later card wants one.
 */
export async function resolveChatRoute(
  h: HubHeaders,
  opts?: {
    /**
     * Card ۲۶: an explicit route the owner picked in the UI (e.g. `OLLAMA`
     * from the new picker entry), sent as `route` on the body. The gateway
     * does not read this field yet — `GenerateDto`/`ChatDto` have no `route`
     * property, so `ValidationPipe({ whitelist: true })` strips it before
     * `RouteResolverService.resolveRoute()` (which already accepts a
     * `requestedRoute` argument) ever sees it; see this card's report for
     * the gateway change that wires it up. Sent anyway — once that lands,
     * this call site needs no change at all — and `route.ts`'s caller
     * additionally checks `resolved.value.route === requestedRoute` itself,
     * so "the gateway silently ignores this field today" fails closed
     * (`route_not_allowed`) instead of creating a conversation on the wrong
     * route.
     */
    requestedRoute?: AiRoute
  },
): Promise<HubResult<{ route: AiRoute; model: string | null }>> {
  const res = await fetch(`${baseUrl()}/v1/generate`, {
    method: 'POST',
    headers: commonHeaders(h),
    body: JSON.stringify({
      feature: 'smart-org.chat.resolve-route',
      input: { messages: [{ role: 'user', content: '' }] },
      estimateOnly: true,
      route: opts?.requestedRoute,
    }),
  })
  if (res.status !== 200) {
    return { ok: false, error: await mapGatewayError(res) }
  }
  const json = (await res.json()) as { route: AiRoute; usage?: { model?: string } }
  return { ok: true, value: { route: json.route, model: json.usage?.model ?? null } }
}

export type HubChatMessage = { role: 'user' | 'assistant' | 'system'; content: string }

/**
 * `POST /v1/chat` — the real streaming call. Returns the raw upstream
 * `Response` on success so the route handler can `tee()` its body: one
 * branch proxied to the browser untouched (stream passthrough, not
 * buffering — the card's explicit requirement), the other parsed here-app-
 * side to persist the assembled `ChatMessage`.
 *
 * A pre-stream rejection (402/403/429/502) is plain JSON — Nest's SSE
 * writer never commits `Content-Type: text/event-stream` until it has an
 * Observable to subscribe to (`chat.controller.ts`'s doc comment) — so
 * `res.status !== 200` here is always a JSON body, never a half-open SSE
 * stream.
 */
export async function sendChatMessage(
  h: HubHeaders,
  args: {
    idempotencyKey: string
    feature: string
    messages: HubChatMessage[]
    providerSessionId?: string
    maxOutputTokens?: number
    /** Card 18 (c): the conversation's own `model` column, sent on EVERY
     * message — for route 1 this is the station id the gateway's
     * `ChatDto.model` expects; every other route's gateway-side code
     * ignores it. `null`/`undefined` conversations (pre-card-18 rows, or
     * non-route-1 ones) simply omit the field. */
    model?: string | null
    /** Card ۲۶: the conversation's own locked-at-creation route, sent on
     * every message — same forward-compatible reasoning as
     * `resolveChatRoute`'s `requestedRoute` above. Harmless no-op against
     * today's gateway (`ChatDto` has no `route` field either). */
    route?: AiRoute
    signal: AbortSignal
  },
): Promise<HubResult<Response>> {
  const res = await fetch(`${baseUrl()}/v1/chat`, {
    method: 'POST',
    headers: { ...commonHeaders(h), 'idempotency-key': args.idempotencyKey },
    body: JSON.stringify({
      feature: args.feature,
      input: { messages: args.messages },
      providerSessionId: args.providerSessionId,
      maxOutputTokens: args.maxOutputTokens,
      model: args.model ?? undefined,
      route: args.route,
    }),
    signal: args.signal,
  })
  if (res.status !== 200 || !res.body) {
    return { ok: false, error: await mapGatewayError(res) }
  }
  return { ok: true, value: res }
}
