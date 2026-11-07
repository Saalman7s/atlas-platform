// lib/console/client.ts — card ۲۸'s own path, and the ONLY place in this
// app that talks to `services/session-console`. The panel never calls
// `claude` directly and never sees `CLAUDE_CONFIG_DIR` (card's 🔴 rule) —
// every fact about a session arrives through this HTTP client.
//
// Card ۶۱: every request function now takes a resolved `ConsoleInstance`
// (URL + token, one per Linux user — `lib/console/instances.ts`) as its
// FIRST argument. This module itself never reads the environment directly
// — that is `instances.ts`'s one job (checked by card's own grep for the
// env-read call in this file ⇒ zero hits, 🔴 non-negotiable test).
//
// Back-compat: every pre-card-۶۱ caller (`app/api/console/**` and others,
// outside this card's paths — کارت ۶۲'s job to migrate) called these
// functions with NO instance argument at all. Those call sites still
// compile and still behave bit-for-bit as before: an omitted instance
// resolves to `instances.ts`'s own back-compat row (`listConsoleInstances()[0]`,
// which is the `'saeed'`/`SESSION_CONSOLE_URL`/`SESSION_CONSOLE_TOKEN` row
// when neither multi-instance env is set — DESIGN.md §۴ default,
// unchanged). `getTimeline`/`getTranscript` use an overload pair for this
// since TS forbids an optional parameter before required ones.
import { listConsoleInstances } from './instances'
import type {
  ConsoleAnswerResult,
  ConsoleChainRow,
  ConsoleInstance,
  ConsoleQuestion,
  ConsoleQuestionResult,
  ConsoleRoleRow,
  ConsoleSessionRow,
  ConsoleSessionSubagent,
  ConsoleSessionTask,
  ConsoleTimelineLine,
  ConsoleTranscriptMessage,
  TranscriptPage,
} from './types'

/** `station` keys into session-console's own `SESSION_CONSOLE_STATIONS`
 * map; `short` is the 8-hex job id. Same regexes as that service's own
 * input validation (README "No argv/flag ever comes from HTTP") — checked
 * AGAIN here, before the value ever reaches a URL template, so a malformed
 * path segment is rejected by this app too and never even reaches the
 * upstream socket. Two independent layers, not one. */
export const STATION_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/
export const SHORT_ID_PATTERN = /^[0-9a-f]{8}$/

export function isValidStation(value: string): boolean {
  return STATION_PATTERN.test(value)
}

export function isValidShortId(value: string): boolean {
  return SHORT_ID_PATTERN.test(value)
}

/** Thrown when the resolved instance has no token — distinct from a
 * network failure so a route can answer "کنسول تنظیم نشده" instead of a
 * generic error. Card's 🔴 rule: never a crash, never a bare 500. */
export class ConsoleNotConfiguredError extends Error {
  constructor() {
    super('SESSION_CONSOLE_TOKEN تنظیم نشده است')
    this.name = 'ConsoleNotConfiguredError'
  }
}

/** Anything upstream — connection refused, timeout, non-2xx. `status` is
 * `null` for a transport-level failure (the upstream never answered at
 * all), or the HTTP status session-console itself returned. */
export class ConsoleUpstreamError extends Error {
  status: number | null
  constructor(status: number | null, message: string) {
    super(message)
    this.name = 'ConsoleUpstreamError'
    this.status = status
  }
}

/** Same truth as before card ۶۱ (`SESSION_CONSOLE_TOKEN` set), now phrased
 * over instances: at least one configured instance carries a token. */
export function isConsoleConfigured(): boolean {
  return listConsoleInstances().some((instance) => Boolean(instance.token))
}

/** An omitted instance (every pre-card-۶۱ call site) resolves to
 * `instances.ts`'s own first/back-compat row. Never falls back silently
 * across a NAMED instance — this only covers the "caller didn't know
 * about instances yet" case, not a missing-token instance (that still
 * throws `ConsoleNotConfiguredError` below, same as always). */
function resolveInstance(instance: ConsoleInstance | undefined): ConsoleInstance {
  if (instance) return instance
  const [fallback] = listConsoleInstances()
  return fallback ?? { key: 'saeed', baseUrl: '', token: '' }
}

async function consoleFetch(instance: ConsoleInstance | undefined, path: string, init?: RequestInit): Promise<Response> {
  const resolved = resolveInstance(instance)
  if (!resolved.token) throw new ConsoleNotConfiguredError()
  try {
    return await fetch(`${resolved.baseUrl}${path}`, {
      ...init,
      headers: { ...(init?.headers ?? {}), authorization: `Bearer ${resolved.token}` },
      cache: 'no-store',
    })
  } catch (error) {
    // ECONNREFUSED / DNS / timeout — session-console down or misrouted.
    // Never an uncaught throw past this module.
    throw new ConsoleUpstreamError(null, error instanceof Error ? error.message : String(error))
  }
}

async function errorBody(res: Response): Promise<string> {
  const body = await res.text().catch(() => '')
  return body.slice(0, 500) || res.statusText || `HTTP ${res.status}`
}

export async function getSessions(instance?: ConsoleInstance): Promise<ConsoleSessionRow[]> {
  const res = await consoleFetch(instance, '/sessions')
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { sessions?: unknown } | null
  return Array.isArray(data?.sessions) ? (data!.sessions as ConsoleSessionRow[]) : []
}

export interface SessionsFanOutResult {
  sessions: ConsoleSessionRow[]
  failed: { instance: string; message: string }[]
}

/** Fan out `getSessions` over several instances at once (card ۶۱) — one
 * instance's failure (network down, 500, missing token) never drops the
 * others' rows; it is reported in `failed` instead. Every returned row is
 * tagged `instance: <that instance's key>` so a caller rendering several
 * users' sessions together can tell them apart (`ConsoleSessionRow.instance`,
 * additive field, کارت ۶۱). */
export async function getSessionsFor(instances: ConsoleInstance[]): Promise<SessionsFanOutResult> {
  const results = await Promise.allSettled(instances.map((instance) => getSessions(instance)))
  const sessions: ConsoleSessionRow[] = []
  const failed: { instance: string; message: string }[] = []
  results.forEach((result, index) => {
    const instance = instances[index]
    if (result.status === 'fulfilled') {
      for (const row of result.value) sessions.push({ ...row, instance: instance.key })
    } else {
      const reason = result.reason
      failed.push({ instance: instance.key, message: reason instanceof Error ? reason.message : String(reason) })
    }
  })
  return { sessions, failed }
}

export interface RolesPage {
  roles: ConsoleRoleRow[]
  skipped: number
}

/** `GET /roles` (card ۵۴) — the EXC-owned chain/app registry, straight
 * through. No field here is derived or filtered by this app: the gate
 * (card ۲۷/۴۶'s `getConsoleGate`) is the only decision this boundary
 * makes before the array reaches the client. A `503` from the service
 * means `roles_unavailable` (the registry file itself is missing or
 * malformed) — distinct from `ConsoleUpstreamError`'s other statuses only
 * in the Persian message the route picks for it, never here. */
export async function getRoles(instance?: ConsoleInstance): Promise<RolesPage> {
  const res = await consoleFetch(instance, '/roles')
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { roles?: unknown; skipped?: unknown } | null
  return {
    roles: Array.isArray(data?.roles) ? (data!.roles as ConsoleRoleRow[]) : [],
    skipped: typeof data?.skipped === 'number' ? data.skipped : 0,
  }
}

/** `GET /chains` (session-console's `lib/chains.js`) — card ۵۷'s own read,
 * added here (not `_lib.ts`) because it is a GET, same posture as
 * `getSessions`/`getRoles`: no unlock token, no X-Console-Unlock header,
 * just the Bearer token every read verb uses. The "جدید" bridge route
 * calls this to decide wake vs successor FROM THE SERVICE's own state —
 * never from the client's request body (م‌۶/م‌۷). */
export async function getChains(instance?: ConsoleInstance): Promise<ConsoleChainRow[]> {
  const res = await consoleFetch(instance, '/chains')
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { chains?: unknown } | null
  return Array.isArray(data?.chains) ? (data!.chains as ConsoleChainRow[]) : []
}

export interface TimelinePage {
  lines: ConsoleTimelineLine[]
  nextOffset: number
}

export function getTimeline(station: string, shortId: string, offset: number): Promise<TimelinePage>
export function getTimeline(instance: ConsoleInstance, station: string, shortId: string, offset: number): Promise<TimelinePage>
export async function getTimeline(
  a: ConsoleInstance | string,
  b: string,
  c: string | number,
  d?: number,
): Promise<TimelinePage> {
  const instance = typeof a === 'string' ? undefined : a
  const station = typeof a === 'string' ? a : b
  const shortId = typeof a === 'string' ? b : (c as string)
  const offset = typeof a === 'string' ? (c as number) : (d as number)

  const res = await consoleFetch(instance, `/sessions/${station}/${shortId}/timeline?offset=${Math.max(0, offset)}`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const text = await res.text()
  const headerOffset = res.headers.get('x-session-console-next-offset')
  let nextOffset = headerOffset && Number.isFinite(Number(headerOffset))
    ? Number(headerOffset)
    : offset + new TextEncoder().encode(text).length

  // SMO-M35/K: if the body does NOT end with '\n', the last piece is a
  // partial NDJSON row that the reaper read mid-write. Do NOT parse it;
  // rewind nextOffset by its byte length so the same bytes are re-read on
  // the next poll (after the writer finishes the line). Only the last piece
  // is treated as partial — mid-body parse failures are still silently
  // skipped to avoid an infinite retry loop on genuinely corrupt rows.
  const parts = text.split('\n')
  const bodyEndsWithNewline = text.endsWith('\n')
  const tailPartial = !bodyEndsWithNewline ? (parts.pop() ?? '') : ''
  if (tailPartial) {
    const tailBytes = new TextEncoder().encode(tailPartial).length
    // Never go below the original offset: the server rejects offset > file size
    // with 400, so going backwards past the last-known-good offset would break
    // the read loop on the next iteration.
    nextOffset = Math.max(offset, nextOffset - tailBytes)
  }

  const lines: ConsoleTimelineLine[] = []
  for (const raw of parts) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    try {
      lines.push(JSON.parse(trimmed) as ConsoleTimelineLine)
    } catch {
      // one malformed NDJSON row (mid-body) must never take the whole tail down
    }
  }
  return { lines, nextOffset }
}

export function getTranscript(station: string, shortId: string, tail?: number): Promise<TranscriptPage>
export function getTranscript(instance: ConsoleInstance, station: string, shortId: string, tail?: number): Promise<TranscriptPage>
export async function getTranscript(
  a: ConsoleInstance | string,
  b: string,
  c?: string | number,
  d?: number,
): Promise<TranscriptPage> {
  const instance = typeof a === 'string' ? undefined : a
  const station = typeof a === 'string' ? a : b
  const shortId = typeof a === 'string' ? b : (c as string)
  const tail = typeof a === 'string' ? (c as number | undefined) : d

  // SMO-M35/J: clamp raised from 50 → 200 to allow "load older" (olderTail
  // goes up to 200 in steps of 40).
  const clampedTail = Math.min(200, Math.max(1, Math.trunc(tail ?? 20) || 20))
  const res = await consoleFetch(instance, `/sessions/${station}/${shortId}/transcript?tail=${clampedTail}`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { messages?: unknown; events?: unknown } | null
  return {
    messages: Array.isArray(data?.messages) ? (data!.messages as ConsoleTranscriptMessage[]) : [],
    events: Array.isArray(data?.events) ? (data!.events as import('./types').ConsoleTranscriptEvent[]) : [],
  }
}

/** `GET /sessions/:station/:short/file?path=<encoded>` (card SMO-M29/3A adds
 * this endpoint on the session-console side; this card's proxy route uses it).
 * Returns the raw upstream `Response` so the caller can stream the body
 * directly without buffering — `consoleFetch` owns the token header and the
 * connection; the Next.js route owns forwarding status/headers/body. Validation
 * of `station` and `shortId` is done here (second layer after the route's own
 * check) so a malformed segment never reaches the upstream URL template. */
export async function fetchConsoleFile(
  instance: ConsoleInstance | undefined,
  station: string,
  shortId: string,
  filePath: string,
): Promise<Response> {
  if (!isValidStation(station) || !isValidShortId(shortId)) {
    throw new ConsoleUpstreamError(400, 'ورودی نامعتبر')
  }
  return consoleFetch(instance, `/sessions/${station}/${shortId}/file?path=${encodeURIComponent(filePath)}`)
}

// ── AskUserQuestion (SMO-M29/6B) ─────────────────────────────────────────────

/**
 * `GET /sessions/:station/:short/question` — returns the current pending
 * question set, or `null` when the upstream answered 204 (no question).
 * A `ConsoleUpstreamError` is thrown for any unexpected non-2xx status.
 */
export async function getQuestion(
  instance: ConsoleInstance | undefined,
  station: string,
  shortId: string,
): Promise<ConsoleQuestionResult | null> {
  if (!isValidStation(station) || !isValidShortId(shortId)) {
    throw new ConsoleUpstreamError(400, 'ورودی نامعتبر')
  }
  const res = await consoleFetch(instance, `/sessions/${station}/${shortId}/question`)
  if (res.status === 204) return null
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as {
    questions?: unknown
    snapshot?: unknown
  } | null
  if (!Array.isArray(data?.questions) || typeof data?.snapshot !== 'string') {
    throw new ConsoleUpstreamError(502, 'پاسخ نامعتبر از کنسول')
  }
  return {
    questions: data.questions as ConsoleQuestion[],
    snapshot: data.snapshot as string,
  }
}

// ── Task list (SMO-M31/11c) ──────────────────────────────────────────────

/**
 * `GET /sessions/:station/:short/tasks` — the session's own task-list card,
 * derived server-side from the transcript (`services/session-console/lib/
 * tasks.js`). Always `200 + {tasks: []}` on "no tasks yet" — unlike
 * `getQuestion` there is no 204 case to special-case here.
 */
export async function getTasks(
  instance: ConsoleInstance | undefined,
  station: string,
  shortId: string,
): Promise<ConsoleSessionTask[]> {
  if (!isValidStation(station) || !isValidShortId(shortId)) {
    throw new ConsoleUpstreamError(400, 'ورودی نامعتبر')
  }
  const res = await consoleFetch(instance, `/sessions/${station}/${shortId}/tasks`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { tasks?: unknown } | null
  if (!Array.isArray(data?.tasks)) {
    throw new ConsoleUpstreamError(502, 'پاسخ نامعتبر از کنسول')
  }
  return (data.tasks as unknown[]).filter(
    (t): t is ConsoleSessionTask =>
      typeof t === 'object' &&
      t !== null &&
      typeof (t as ConsoleSessionTask).id === 'string' &&
      typeof (t as ConsoleSessionTask).text === 'string' &&
      typeof (t as ConsoleSessionTask).status === 'string',
  )
}

// ── Subagent list (SMO-M35/F) ─────────────────────────────────────────────

/**
 * `GET /sessions/:station/:short/subagents` — فهرست دستیارهای یک سشن،
 * از `services/session-console/lib/subagents.js`.
 * همیشه `200 + {subagents: []}` وقتی transcript وجود ندارد.
 */
export async function getSubagents(
  instance: ConsoleInstance | undefined,
  station: string,
  shortId: string,
): Promise<ConsoleSessionSubagent[]> {
  if (!isValidStation(station) || !isValidShortId(shortId)) {
    throw new ConsoleUpstreamError(400, 'ورودی نامعتبر')
  }
  const res = await consoleFetch(instance, `/sessions/${station}/${shortId}/subagents`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { subagents?: unknown } | null
  if (!Array.isArray(data?.subagents)) {
    throw new ConsoleUpstreamError(502, 'پاسخ نامعتبر از کنسول')
  }
  return (data.subagents as unknown[]).filter(
    (s): s is ConsoleSessionSubagent =>
      typeof s === 'object' &&
      s !== null &&
      typeof (s as ConsoleSessionSubagent).title === 'string' &&
      typeof (s as ConsoleSessionSubagent).status === 'string',
  )
}

/**
 * `POST /sessions/:station/:short/answer` — submit answers or cancel.
 * `resignedToken` must already be re-signed for the target instance's own
 * secret (the caller/route layer does this via `resignUnlockTokenFor`,
 * same as `consoleWriteFetch` in `actions/_lib.ts`).
 *
 * `freeTexts[i]` (SMO-M31/10c) carries the "دیگر" option's typed text for
 * question i, or `null`/absent when that question did not use it — same
 * shape session-console's own `handleAnswer` validates, forwarded verbatim.
 *
 * Returns:
 *  - `{ ok: true }` on success
 *  - `{ ok: false, reason }` when the service rejected the answer
 *  - `{ questionChanged: true, code }` when the upstream returned 409 —
 *    SMO-M33/3: `code` is the upstream's own `error` body field
 *    (`question_changed` / `question_shape_unknown` / `answer_in_progress`
 *    / …), read from the 409 response body instead of discarded. Before
 *    this card every 409 collapsed to the same `{ questionChanged: true }`,
 *    so the panel, the audit log, and the Persian message all lost which
 *    of the three reasons actually fired.
 */
export async function postAnswer(
  instance: ConsoleInstance | undefined,
  station: string,
  shortId: string,
  resignedToken: string,
  body:
    | { answers: number[][]; freeTexts?: (string | null)[]; snapshot: string }
    | { cancel: true; snapshot: string },
): Promise<ConsoleAnswerResult> {
  if (!isValidStation(station) || !isValidShortId(shortId)) {
    throw new ConsoleUpstreamError(400, 'ورودی نامعتبر')
  }
  const resolved = resolveInstance(instance)
  if (!resolved.token) throw new ConsoleNotConfiguredError()
  let res: Response
  try {
    res = await fetch(`${resolved.baseUrl}/sessions/${station}/${shortId}/answer`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${resolved.token}`,
        'x-console-unlock': resignedToken,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
  } catch (error) {
    throw new ConsoleUpstreamError(null, error instanceof Error ? error.message : String(error))
  }
  if (res.status === 409) {
    // SMO-M33/8 item 2: parse the upstream's own `error` field instead of
    // discarding it. The three known codes are `question_changed`,
    // `question_shape_unknown`, `answer_in_progress`; any future code passes
    // through verbatim and `questionAnswerErrorFor` maps it to Persian.
    const body409 = (await res.json().catch(() => null)) as { error?: string } | null
    const code =
      typeof body409?.error === 'string' && body409.error !== ''
        ? body409.error
        : 'question_changed'
    return { questionChanged: true as const, code }
  }
  const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  return data?.ok === true
    ? { ok: true }
    : { ok: false, reason: (data?.reason as string | undefined) ?? 'خطای کنسول' }
}
