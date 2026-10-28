// lib/console/client.ts — card ۲۸'s own path, and the ONLY place in this
// app that talks to `services/session-console`. The panel never calls
// `claude` directly and never sees `CLAUDE_CONFIG_DIR` (card's 🔴 rule) —
// every fact about a session arrives through this HTTP client.
//
// Reads exactly two env vars: `SESSION_CONSOLE_URL` (default
// `http://127.0.0.1:4033`, per DESIGN.md §۴) and `SESSION_CONSOLE_TOKEN`
// (no default — it is a secret). Card ۳۱ documents both in
// `apps/smart-org/.env.example`, a path this card does not own.
import type {
  ConsoleChainRow,
  ConsoleRoleRow,
  ConsoleSessionRow,
  ConsoleTimelineLine,
  ConsoleTranscriptMessage,
} from './types'

const DEFAULT_BASE_URL = 'http://127.0.0.1:4033'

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

/** Thrown when `SESSION_CONSOLE_TOKEN` is unset — distinct from a network
 * failure so a route can answer "کنسول تنظیم نشده" instead of a generic
 * error. Card's 🔴 rule: never a crash, never a bare 500. */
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

export function isConsoleConfigured(): boolean {
  return Boolean(process.env.SESSION_CONSOLE_TOKEN)
}

function baseUrl(): string {
  return (process.env.SESSION_CONSOLE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '')
}

async function consoleFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = process.env.SESSION_CONSOLE_TOKEN
  if (!token) throw new ConsoleNotConfiguredError()
  try {
    return await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: { ...(init?.headers ?? {}), authorization: `Bearer ${token}` },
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

export async function getSessions(): Promise<ConsoleSessionRow[]> {
  const res = await consoleFetch('/sessions')
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { sessions?: unknown } | null
  return Array.isArray(data?.sessions) ? (data!.sessions as ConsoleSessionRow[]) : []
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
export async function getRoles(): Promise<RolesPage> {
  const res = await consoleFetch('/roles')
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
export async function getChains(): Promise<ConsoleChainRow[]> {
  const res = await consoleFetch('/chains')
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { chains?: unknown } | null
  return Array.isArray(data?.chains) ? (data!.chains as ConsoleChainRow[]) : []
}

export interface TimelinePage {
  lines: ConsoleTimelineLine[]
  nextOffset: number
}

export async function getTimeline(station: string, shortId: string, offset: number): Promise<TimelinePage> {
  const res = await consoleFetch(`/sessions/${station}/${shortId}/timeline?offset=${Math.max(0, offset)}`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const text = await res.text()
  const headerOffset = res.headers.get('x-session-console-next-offset')
  const nextOffset = headerOffset && Number.isFinite(Number(headerOffset))
    ? Number(headerOffset)
    : offset + new TextEncoder().encode(text).length

  const lines: ConsoleTimelineLine[] = []
  for (const raw of text.split('\n')) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    try {
      lines.push(JSON.parse(trimmed) as ConsoleTimelineLine)
    } catch {
      // one malformed NDJSON row must never take the whole tail down
    }
  }
  return { lines, nextOffset }
}

export async function getTranscript(station: string, shortId: string, tail = 20): Promise<ConsoleTranscriptMessage[]> {
  const clampedTail = Math.min(50, Math.max(1, Math.trunc(tail) || 20))
  const res = await consoleFetch(`/sessions/${station}/${shortId}/transcript?tail=${clampedTail}`)
  if (!res.ok) throw new ConsoleUpstreamError(res.status, await errorBody(res))
  const data = (await res.json().catch(() => null)) as { messages?: unknown } | null
  return Array.isArray(data?.messages) ? (data!.messages as ConsoleTranscriptMessage[]) : []
}
