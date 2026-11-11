// lib/meetings/live-assist.ts — §۲ "سؤال پیشنهادی زنده": every 3rd stored
// chunk (or ≥۲۰۰ new words, whichever first), fire-and-forget, build a
// prompt from the last ~3 minutes of live text + the running summary +
// mode + agenda, call the gateway via the EXISTING `lib/ai/hub-client.ts`
// (never a provider SDK, never a new gateway call shape), validate the
// JSON answer with zod, drop near-duplicates of recent suggestions, insert
// the rest as `MeetingSuggestion` rows, and keep a running summary on
// `Meeting.summary`.
//
// §۵ privacy, enforced here and nowhere else in this module: `confidential`
// meetings request `AiRoute.OLLAMA` explicitly and ABORT (no call at all)
// if the gateway would answer with anything else — same fail-closed shape
// `app/api/chat/route.ts`'s own `requestedOllama` branch already uses, not
// a new policy invented for this card.
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { AiRoute, db, MeetingKind, MeetingSuggestionKind, WorkspaceRole, type Meeting } from '@/lib/db'
import { requireRouteOneAccess } from '@/lib/ai/staff-access'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute, sendChatMessage, type HubHeaders } from '@/lib/ai/hub-client'
import { parseSseEvents } from '@/lib/ai/sse'
import { buildMeetingPrompt } from './prompts/meeting'
import { buildClassTeachPrompt } from './prompts/class-teach'
import { buildClassLearnPrompt } from './prompts/class-learn'

const LOOKBACK_MS = 3 * 60 * 1000
const SUMMARY_CHAR_BUDGET = 1500 // ~150 fa words at ~10 chars/word, generous
const RECENT_DEDUP_WINDOW = 20
const DUPLICATE_SIMILARITY_THRESHOLD = 0.7
const CHUNK_TRIGGER_EVERY = 3
const WORD_TRIGGER_THRESHOLD = 200
const CALL_TIMEOUT_MS = 30_000

// ── trigger bookkeeping (§۲'s cadence) ──────────────────────────────────

interface AssistCadence {
  chunkCount: number
  wordsSinceLastRun: number
}

const cadence = new Map<string, AssistCadence>()
/** One in-flight assist call per meeting (card's own 🔴 rule) — a slow
 * LLM round-trip must never stack a second one on top while it's still
 * running. */
const inFlight = new Set<string>()

/**
 * Called after a chunk's segments are stored (never for a skipped/
 * duplicate chunk — those carry no new words). Decides whether this is
 * the 3rd chunk since the last run, or ≥۲۰۰ new words, and if so fires
 * `runLiveAssist` WITHOUT awaiting it — the caller (`live-chunk.ts`) must
 * never block the chunk response on this.
 */
export function notifyChunkStored(meeting: Meeting, newWordCount: number): void {
  const state = cadence.get(meeting.id) ?? { chunkCount: 0, wordsSinceLastRun: 0 }
  state.chunkCount += 1
  state.wordsSinceLastRun += newWordCount
  cadence.set(meeting.id, state)

  if (state.chunkCount % CHUNK_TRIGGER_EVERY === 0 || state.wordsSinceLastRun >= WORD_TRIGGER_THRESHOLD) {
    state.wordsSinceLastRun = 0
    void runLiveAssist(meeting).catch((error) => {
      console.error(`[meetings/live-assist] fire-and-forget run failed for meeting ${meeting.id}`, error)
    })
  }
}

/** `live/stop` calls this — a meeting that starts again later (or a brand
 * new one that happens to reuse nothing) should not inherit stale cadence
 * counters. */
export function resetCadence(meetingId: string): void {
  cadence.delete(meetingId)
}

// ── the run itself ───────────────────────────────────────────────────────

const PROMPT_BUILDERS: Record<MeetingKind, (input: Parameters<typeof buildMeetingPrompt>[0]) => string> = {
  [MeetingKind.MEETING]: buildMeetingPrompt,
  [MeetingKind.CLASS_TEACH]: buildClassTeachPrompt,
  [MeetingKind.CLASS_LEARN]: buildClassLearnPrompt,
}

const AssistOutputSchema = z.object({
  questions: z.array(z.string()).max(3).optional().default([]),
  notes: z.array(z.string()).max(3).optional().default([]),
  terms: z
    .array(z.object({ term: z.string(), detail: z.string() }))
    .max(3)
    .optional()
    .default([]),
  summary: z.string().optional().default(''),
})

function formatMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function extractJsonBlock(raw: string): string {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) return fence[1]
  const first = raw.indexOf('{')
  const last = raw.lastIndexOf('}')
  if (first !== -1 && last !== -1 && last > first) return raw.slice(first, last + 1)
  return raw
}

function parseAssistOutput(raw: string): z.infer<typeof AssistOutputSchema> | null {
  let json: unknown
  try {
    json = JSON.parse(extractJsonBlock(raw))
  } catch {
    console.error('[meetings/live-assist] model answer was not valid JSON', raw.slice(0, 300))
    return null
  }
  const result = AssistOutputSchema.safeParse(json)
  if (!result.success) {
    console.error('[meetings/live-assist] model answer failed schema validation', result.error.message)
    return null
  }
  return result.data
}

/** Persian-text normalized word set, for a cheap but effective similarity
 * check — exact zıbr/half-space differences, trailing punctuation, and
 * casing must not defeat dedup. */
function wordSet(text: string): Set<string> {
  const normalized = text
    .replace(/[‌]/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[.,!?؟،؛:"'«»()\-]/g, ' ')
  return new Set(normalized.split(/\s+/).filter(Boolean))
}

function similarity(a: string, b: string): number {
  const wa = wordSet(a)
  const wb = wordSet(b)
  if (wa.size === 0 || wb.size === 0) return 0
  let common = 0
  for (const word of wa) if (wb.has(word)) common += 1
  return common / Math.max(wa.size, wb.size)
}

/** Inserts the texts that are NOT near-duplicates of the `RECENT_DEDUP_
 * WINDOW` most recent suggestions of the same kind (or of each other,
 * within this same batch) for this meeting. */
async function insertDedupedTexts(
  meetingId: string,
  kind: typeof MeetingSuggestionKind.QUESTION | typeof MeetingSuggestionKind.NOTE,
  texts: string[],
  atMs: number,
): Promise<number> {
  if (texts.length === 0) return 0
  const recent = await db.meetingSuggestion.findMany({
    where: { meetingId, kind },
    orderBy: { createdAt: 'desc' },
    take: RECENT_DEDUP_WINDOW,
    select: { text: true },
  })
  const seen = recent.map((r) => r.text)
  let inserted = 0
  for (const raw of texts.slice(0, 3)) {
    const text = raw.trim()
    if (!text) continue
    if (seen.some((existing) => similarity(existing, text) >= DUPLICATE_SIMILARITY_THRESHOLD)) continue
    await db.meetingSuggestion.create({ data: { meetingId, kind, text, atMs } })
    seen.push(text)
    inserted += 1
  }
  return inserted
}

async function insertDedupedTerms(
  meetingId: string,
  terms: { term: string; detail: string }[],
  atMs: number,
): Promise<number> {
  if (terms.length === 0) return 0
  const recent = await db.meetingSuggestion.findMany({
    where: { meetingId, kind: MeetingSuggestionKind.TERM },
    orderBy: { createdAt: 'desc' },
    take: RECENT_DEDUP_WINDOW,
    select: { text: true },
  })
  const seen = recent.map((r) => r.text)
  let inserted = 0
  for (const { term, detail } of terms.slice(0, 3)) {
    const text = term.trim()
    if (!text) continue
    if (seen.some((existing) => similarity(existing, text) >= DUPLICATE_SIMILARITY_THRESHOLD)) continue
    await db.meetingSuggestion.create({
      data: { meetingId, kind: MeetingSuggestionKind.TERM, text, detail: detail.trim() || null, atMs },
    })
    seen.push(text)
    inserted += 1
  }
  return inserted
}

export interface AssistLlmResult {
  text: string
  route: AiRoute
}

/**
 * Resolves the route EXACTLY the way `app/api/chat/route.ts` does for its
 * own Ollama picker — one `resolveChatRoute` call decides the route AND
 * the model, then `sendChatMessage` is given that SAME route/model
 * explicitly, so the call that actually runs can never silently diverge
 * from the route this function checked. `confidential` meetings request
 * `AiRoute.OLLAMA`; anything the gateway resolves to OTHER than Ollama for
 * a confidential meeting is refused, not retried on a different route.
 */
export async function callAssistLlm(args: {
  h: HubHeaders
  confidential: boolean
  prompt: string
  /** The person the call is made for (the secretary). Route ۱
   * (`CLAUDE_CODE_OWNER`) needs a real station id as `model` — the
   * gateway rejects the generic `claude-code-cli` with
   * `unknown Claude Code station` (smoke test 1405-08-20) — so it goes
   * through the same `requireRouteOneAccess` gate the chat route uses. */
  membership?: { id: string; role: WorkspaceRole }
}): Promise<AssistLlmResult | null> {
  const resolved = await resolveChatRoute(args.h, args.confidential ? { requestedRoute: AiRoute.OLLAMA } : undefined)
  if (!resolved.ok) {
    console.error('[meetings/live-assist] route resolution failed', resolved.error)
    return null
  }
  if (args.confidential && resolved.value.route !== AiRoute.OLLAMA) {
    console.error(
      `[meetings/live-assist] confidential meeting resolved to ${resolved.value.route}, not OLLAMA — refusing to call it`,
    )
    return null
  }

  let model = resolved.value.model
  if (resolved.value.route === AiRoute.CLAUDE_CODE_OWNER) {
    const access = await requireRouteOneAccess(args.membership ?? {}, null)
    if (!access.ok) {
      console.error(`[meetings/live-assist] no route-1 access to station ${access.station} — skipping`)
      return null
    }
    model = access.station
  }

  const sent = await sendChatMessage(args.h, {
    idempotencyKey: randomUUID(),
    feature: 'smart-org.meetings.live-assist',
    messages: [{ role: 'user', content: args.prompt }],
    model,
    route: resolved.value.route,
    maxOutputTokens: 700,
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  })
  if (!sent.ok) {
    console.error('[meetings/live-assist] gateway call failed', sent.error)
    return null
  }

  let text = ''
  let sawError: string | null = null
  for await (const event of parseSseEvents(sent.value.body!)) {
    if (event.type === 'text_delta') text += event.text
    else if (event.type === 'error') sawError = event.message
    if (event.type === 'done' || event.type === 'error') break
  }
  if (sawError) {
    console.error('[meetings/live-assist] gateway stream error', sawError)
    return null
  }
  return { text, route: resolved.value.route }
}

/**
 * The actual assist pass for one meeting. Never throws out to its caller
 * — every failure path (no transcript yet, workspace has no ai-hub link,
 * LLM/route failure, bad JSON) logs and returns, because this always runs
 * fire-and-forget and must never surface as a chunk-request failure.
 */
export async function runLiveAssist(meeting: Meeting): Promise<void> {
  if (inFlight.has(meeting.id)) return
  inFlight.add(meeting.id)
  try {
    const latest = await db.meetingLiveSegment.findFirst({
      where: { meetingId: meeting.id, gap: false },
      orderBy: { endMs: 'desc' },
    })
    if (!latest) return

    const cutoff = Math.max(0, latest.endMs - LOOKBACK_MS)
    const segments = await db.meetingLiveSegment.findMany({
      where: { meetingId: meeting.id, gap: false, endMs: { gte: cutoff } },
      orderBy: { startMs: 'asc' },
    })
    const transcript = segments
      .map((s) => `[${formatMs(s.startMs)}] ${s.text}`)
      .join('\n')
      .trim()
    if (!transcript) return

    const link = await getWorkspaceAiTenant(meeting.workspaceId)
    if (!link) {
      console.error(`[meetings/live-assist] workspace ${meeting.workspaceId} has no ai-hub tenant link — skipping`)
      return
    }

    // Subject ref: the secretary's User, same "per-user grant" reasoning
    // `hub-client.ts`'s `HubHeaders.subjectRef` doc comment gives for the
    // chat route — this background job has no "logged-in caller" of its
    // own, so the meeting's own secretary (the person §۵ holds
    // responsible for it) stands in for one.
    const secretary = await db.membership.findUnique({
      where: { id: meeting.secretaryMembershipId },
      select: { id: true, userId: true, role: true },
    })
    if (!secretary) return

    const allowTerms = meeting.kind === MeetingKind.CLASS_LEARN
    const prompt = PROMPT_BUILDERS[meeting.kind]({
      transcript,
      summary: meeting.summary ?? '',
      agenda: meeting.agenda ?? null,
      allowTerms,
    })

    const result = await callAssistLlm({
      h: { token: link.token, workspaceId: meeting.workspaceId, subjectRef: secretary.userId },
      confidential: meeting.confidential,
      prompt,
      membership: { id: secretary.id, role: secretary.role },
    })
    if (!result) return

    const parsed = parseAssistOutput(result.text)
    if (!parsed) return

    const atMs = latest.endMs
    await insertDedupedTexts(meeting.id, MeetingSuggestionKind.QUESTION, parsed.questions, atMs)
    await insertDedupedTexts(meeting.id, MeetingSuggestionKind.NOTE, parsed.notes, atMs)
    if (allowTerms) {
      await insertDedupedTerms(meeting.id, parsed.terms, atMs)
    }

    const summary = parsed.summary.trim().slice(0, SUMMARY_CHAR_BUDGET)
    await db.meeting.update({
      where: { id: meeting.id },
      data: { ...(summary ? { summary } : {}), llmRoute: result.route },
    })
  } catch (error) {
    console.error(`[meetings/live-assist] run failed for meeting ${meeting.id}`, error)
  } finally {
    inFlight.delete(meeting.id)
  }
}

/** Test-only escape hatch, same posture as `live-session.ts`'s. */
export const __testing = { cadence, inFlight }
