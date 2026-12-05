// lib/console/types.ts — card ۲۸'s own path. Mirrors the JSON shapes
// `services/session-console` (card ۲۷/۳۰) returns. No shared types package
// crosses the app/service boundary (same reasoning as `lib/ai/sse.ts`'s doc
// comment for the ai-hub boundary) — this is a local, deliberately loose
// mirror, not a generated client.

/** `background` sessions carry `state`; `interactive` ones never do
 * (DESIGN.md §۲). Left as `string` too so an unrecognised future value
 * degrades to the generic badge instead of a TypeScript narrowing bug. */
export type ConsoleSessionState = 'working' | 'idle' | 'blocked' | 'done' | 'stopped' | 'failed' | string
export type ConsoleSessionKind = 'interactive' | 'background' | string

/** One row of `GET /sessions` (session-console README) — either a real
 * session row, or `{station, error}` for a station whose `claude` call
 * failed (card ۲۷'s per-station isolation; the rest of the array is still
 * usable, so this is a union of shapes on the SAME array, not a separate
 * error channel). */
export interface ConsoleSessionRow {
  station: string
  /** Persian label for display; API paths continue using the station key. */
  stationLabel?: string
  /** which session-console INSTANCE this row came from (کارت ۶۱'s
   * `getSessionsFor` fan-out) — absent on a row from a plain single-
   * instance `getSessions()` call. Instance ≠ station (کارت ۶۱'s 🔴
   * note): this is the Linux-user key (`ConsoleInstance.key`), `station`
   * below stays that instance's own `SESSION_CONSOLE_STATIONS` key. */
  instance?: string
  id?: string
  sessionId?: string
  cwd?: string
  name?: string
  kind?: ConsoleSessionKind
  pid?: number
  status?: string
  /** epoch ms, straight from `claude agents --json --all` (measured field
   * name: `startedAt`) — creation time; last activity is `lastActivityAt`
   * (SMO-M36/E1) from session-console's own enrichment. */
  startedAt?: number
  state?: ConsoleSessionState
  detail?: string
  /** `state.json`'s own `tokens` — measured SMO-M36/C: NOT the context
   * size (the daemon's running output-token count). Use `contextTokens`. */
  tokens?: number
  /** SMO-M36/C: current context size — the transcript's last main-thread
   * assistant `usage` (input + cache_read + cache_creation). Absent when
   * unknown (interactive row, no turn yet); never 0. */
  contextTokens?: number
  /** SMO-M36/E1 (`services/session-console/lib/effective-activity.js`):
   * own `state === 'working'` OR a subagent/background bash/monitor still in
   * flight (`inFlight`/`children` of state.json, updated <6h ago) — so a
   * `done`/`idle` manager whose worker is running reads «در حال کار».
   * Absent on interactive rows and on older consoles. */
  busy?: boolean
  /** SMO-M36/E1: epoch ms of state.json `updatedAt` — last activity (sort,
   * 5-day archive). Absent when unknown. */
  lastActivityAt?: number
  enrichError?: string
  /** present only on the one-row-per-broken-station shape */
  error?: string
}

export function isConsoleStationError(row: ConsoleSessionRow): boolean {
  return typeof row.error === 'string' && row.sessionId === undefined
}

/** One row of `GET /roles` (card ۵۴, `EXC-ROLES-BRIEF.md` contract) — the
 * EXC-owned chain/app registry the "new" button needs to build a fresh
 * chain. `verified: false` marks a role EXC listed but has not reviewed
 * yet (card 54's `unverified` set) — card ۵۷'s own job to badge, not this
 * card's: this type and `getRoles()` only carry the field through. */
export interface ConsoleRoleRow {
  code: string
  kind: 'role' | 'app' | string
  label: string
  station: string
  cwd: string
  model: string
  active: true
  titleTemplate?: string
  firstTurnHint?: string
  verified: boolean
}

/** One member row inside `GET /chains`'s per-chain `members` array
 * (session-console's `lib/chains.js`'s `buildChains`) — card ۵۷ addition,
 * outside this card's listed paths but additive-only (noted in that
 * card's report, same posture `getRoles`/`ConsoleRoleRow` already used
 * for card ۵۶). `n` is the `-M<n>` suffix parsed from the session name. */
export interface ConsoleChainMember {
  station: string
  id?: string
  sessionId?: string
  name?: string
  cwd?: string
  state?: ConsoleSessionState
  n: number
}

/** One row of `GET /chains` — card ۵۷'s own decision input for "wake the
 * live self" vs "successor from the newest dead member" (DESIGN-51.md
 * م‌۷). `self` is `null` exactly when every member of the chain is dead —
 * that `null` is the signal to take the successor path; `self` enriched
 * (service's `enrichWithJobState`) carries `respawnFlags`/`cwd` too, but
 * this app never reads those fields itself (DESIGN.md §۴-۱: never
 * synthesize a respawn command client-side) — they are mirrored here only
 * because the upstream object carries them. */
export interface ConsoleChainRow {
  code: string
  self: (ConsoleChainMember & { respawnFlags?: unknown[] | null; respawnFlagsError?: string }) | null
  members: ConsoleChainMember[]
}

/** One line of `jobs/<short>/timeline.jsonl`, exactly as session-console
 * relays its bytes (DESIGN.md §۲). */
export interface ConsoleTimelineLine {
  at: string
  state?: string
  detail?: string
  text?: string
}

/** One attached file inside a transcript message — produced when a session
 * calls `SendUserFile` (card SMO-M29). `path` is the absolute server-side
 * path the console's `GET /sessions/:station/:short/file` endpoint serves;
 * `size` is `null` when the upstream stat failed (file missing or unreadable
 * but still referenced). */
export interface ConsoleTranscriptFile {
  path: string
  name: string
  size: number | null
  mime: string
}

export interface ConsoleTranscriptMessage {
  type: 'user' | 'assistant'
  timestamp: string
  text: string
  /** Full ISO timestamp (not truncated to minutes); used for correct sorting
   * among timeline messages. Omitted if the transcript source did not provide
   * a timestamp. */
  at?: string
  /** Stable JSONL-line uuid from the transcript (SMO-M35/H). When present,
   * used as the deduplication key instead of the minute-prefix+100-char-text
   * fallback, so two messages with identical text in the same minute are
   * never conflated. */
  uuid?: string
  /** Files attached to this message via `SendUserFile` (SMO-M29). Present
   * only on turns that actually produced at least one file. */
  files?: ConsoleTranscriptFile[]
  /**
   * SMO-M34/E — set by the server (transcript.js) BEFORE stripping paste
   * wrappers, so the client does not need to re-derive a decision the server
   * already has the correct raw data for.
   *
   * `true`:  this `user` turn contained at least one real system-XML tag
   *          (task-notification, cross-session-message, etc.) **outside** any
   *          `<pasted_content>` region — render it as an assistant-style bubble.
   * `false`: no system tags outside paste regions — render as a user bubble.
   * `undefined`: old server that did not set this field yet — fall back to
   *          the client-side `containsSystemTags(msg.text)` guard.
   *
   * Only present on `type === 'user'` messages.
   */
  systemInjected?: boolean
}

/**
 * One system event from `GET /sessions/:station/:short/transcript`'s
 * `events[]` array (SMO-M35/H, `lib/transcript.js`'s `tailSystemEvents`).
 * `kind` is a closed set of 8 values; `title` is raw (≤120 chars); `body`
 * is optional detail (≤1000 chars); `meta` carries kind-specific structured
 * data. `uuid` may be absent for events that share the JSONL line's uuid
 * with their originating message.
 */
export interface ConsoleTranscriptEvent {
  kind:
    | 'hook_warning'
    | 'qa'
    | 'message_out'
    | 'agent_spawned'
    | 'slash_command'
    | 'away_summary'
    | 'compact_summary'
    | 'interrupted'
  at: string
  uuid?: string
  title: string
  body?: string
  meta?: Record<string, unknown>
}

/**
 * Paged transcript result — `{messages, events}` returned by
 * `GET /sessions/:station/:short/transcript?tail=N` (SMO-M35/J).
 * Both arrays are always present (may be empty).
 */
export interface TranscriptPage {
  messages: ConsoleTranscriptMessage[]
  events: ConsoleTranscriptEvent[]
  /** SMO-M36/C: same meaning as `ConsoleSessionRow.contextTokens`; the
   * service sends it, `client.ts` does not pass it through yet. */
  contextTokens?: number
}

/**
 * The SSE event union THIS app's own timeline proxy route emits — not
 * session-console's wire shape (that service has no server push at all,
 * DESIGN.md §۲ measured: the live effect is synthesized here by polling,
 * see `lib/console/sse.ts`). `line`/`offset` repeat for every poll tick
 * that found something new; `closed` is terminal (no reconnect, card's 🔴
 * rule for a `done`/`stopped` session); `error` lets the client show the
 * "قطع شد" badge and retry with backoff.
 */
export type ConsoleTimelineSseEvent =
  | { type: 'line'; line: ConsoleTimelineLine }
  | { type: 'offset'; offset: number }
  | { type: 'closed'; reason: 'done' | 'stopped' | 'max-duration' }
  | { type: 'error'; message: string }
  // کارت ۴۰ (یافته‌ی verify ی ۲۸): یک شکست گذرای یک تیک upstream (مثلاً
  // session-console's own 429 rate-limit — DESIGN.md §۲ measured a shared
  // ۶۰/دقیقه token bucket across list+timeline) — جریان را نمی‌بندد، فقط
  // نشان می‌دهد. چند شکست پیاپی (`sse.ts`'s own `MAX_CONSECUTIVE_RETRIES`)
  // هنوز `error` واقعی می‌شود، که جریان را می‌بندد و کلاینت را به
  // reconnect-from-scratch با backoff می‌فرستد — همان رفتار قبلی.
  | { type: 'retry'; message: string }

/** One session-console instance — one per Linux user
 * (`DESIGN-PERUSER.md` §۱ row "کاربر لینوکس ⇒ کنسول", تصمیم ۲۰/۲۰-ت).
 * `key` is the Linux username (same value `User.linuxUser`, کارت ۶۰,
 * stores) — the only identifier `instances.ts` hands to `client.ts` and
 * (کارت ۶۲'s) routes hand onward. Instance ≠ station (کارت ۶۱'s 🔴
 * note): `key` selects WHICH session-console process/port to call;
 * `station` (see `ConsoleSessionRow`) is that instance's own
 * `SESSION_CONSOLE_STATIONS` key, e.g. tech01's instance has two
 * stations, `tech01` and `tech01-redman`. */
export interface ConsoleInstance {
  key: string
  baseUrl: string
  token: string
}

// ── AskUserQuestion (SMO-M29/6B) ─────────────────────────────────────────────

/** One selectable option inside a `ConsoleQuestion`. */
export interface ConsoleQuestionOption {
  label: string
  description?: string
}

/**
 * One question from `GET /sessions/:station/:short/question`.
 *
 * SMO-M33/3: `multiSelect: null` means UNRESOLVED, not "assume multi" — the
 * previous contract ("`true` or `null` both ⇒ checkboxes") was the reported
 * bug: a real single-select question whose transcript lookup hadn't caught
 * up yet rendered checkboxes. The UI must render radio (plus a short note)
 * for `null`, and only checkboxes for a confirmed `multiSelect: true`.
 */
export interface ConsoleQuestion {
  question: string
  header?: string
  multiSelect: boolean | null
  options: ConsoleQuestionOption[]
}

/**
 * Result from `GET /sessions/:station/:short/question`.
 * When the response is 204 this interface is not returned — the caller
 * treats 204 as "no question pending" without parsing a body.
 */
export interface ConsoleQuestionResult {
  questions: ConsoleQuestion[]
  snapshot: string
}

// ── Task list (SMO-M31/11b) ──────────────────────────────────────────────

/** One task on the session's own task-list card, derived server-side
 * (`services/session-console/lib/tasks.js`) from the transcript's
 * `TaskCreate`/`TaskUpdate`/`TodoWrite` tool_use calls. */
export interface ConsoleSessionTask {
  id: string
  text: string
  status: 'pending' | 'in_progress' | 'completed'
}

/**
 * Result from `POST /sessions/:station/:short/answer`.
 *
 * SMO-M33/3 item 3: a 409 is surfaced as `{ questionChanged: true, code }`
 * — `code` is session-console's own `error` body field verbatim
 * (`question_changed` | `question_shape_unknown` | `answer_in_progress` |
 * any future code this app hasn't learned yet), not collapsed to a single
 * boolean. The caller re-polls either way; `code` only picks which Persian
 * sentence (`questionAnswerErrorFor`, `app/dashboard/chat/strings.ts`) and
 * which `ConsoleAuditLog` argv value to use.
 */
export type ConsoleAnswerResult =
  | { ok: true }
  | { ok: false; reason: string }
  | { questionChanged: true; code: string }

// ── Subagent list (SMO-M35/F) ─────────────────────────────────────────────

/**
 * یک دستیار (sub-agent) متعلق به یک سشن والد، از
 * `GET /sessions/:station/:short/subagents`.
 * - `id`/`agentId`: شناسه‌های داخلی — روی صفحه نیایند.
 * - `summary`: ≤ ۲۰۰ نویسه، از transcript.
 */
export interface ConsoleSessionSubagent {
  id: string | null
  agentId: string | null
  title: string
  type: string | null
  model: string | null
  status: 'running' | 'completed' | 'failed'
  summary: string
  at: string | null
}
