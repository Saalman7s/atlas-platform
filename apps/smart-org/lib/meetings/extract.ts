// lib/meetings/extract.ts — SMO-M49 card 7's post-meeting extraction.
// `pipeline.ts` is the only caller: it loads the second-pass transcript
// (card 6) and hands the segments here; this module turns them into a
// summary + `MeetingItem` rows (+ `MeetingSuggestion` TERM rows for
// `CLASS_LEARN` vocabulary) and never touches the database itself —
// `pipeline.ts` does the one write transaction, same division of labour
// `live-chunk.ts`/`live-assist.ts` already have (storage vs. generation).
//
// Calls the gateway via `lib/ai/hub-client.ts` EXACTLY the way
// `live-assist.ts` does: one `resolveChatRoute` call decides route+model,
// `confidential` meetings request `AiRoute.OLLAMA` and ABORT (no call at
// all) if the gateway would answer with anything else — same fail-closed
// shape, not a new policy. NOT literally importing `live-assist.ts`'s
// `callAssistLlm`: that function's 700-token cap and 30s timeout are sized
// for a 3-sentence live suggestion, not a whole meeting's extraction —
// reusing it here would silently truncate every answer. This file mirrors
// its PATTERN instead, sized for its own job.
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { AiRoute, db, MeetingItemKind, MeetingKind, WorkspaceRole, type Meeting } from '@/lib/db'
import { requireRouteOneAccess } from '@/lib/ai/staff-access'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute, sendChatMessage, type HubHeaders } from '@/lib/ai/hub-client'
import { parseSseEvents } from '@/lib/ai/sse'
import { toGregorian, getJalaliYear } from '@atlas/persian-date'
import { buildMeetingExtractPrompt } from './prompts/extract-meeting'
import { buildClassTeachExtractPrompt } from './prompts/extract-class-teach'
import { buildClassLearnExtractPrompt } from './prompts/extract-class-learn'
import type { ExtractPromptInput } from './prompts/extract-shared'

// ── transcript shape — see `pipeline.ts`'s own header for the "assumed,
// not yet confirmed against card 6" note on this exact shape ────────────
export interface TranscriptSegment {
  startMs: number
  endMs: number
  text: string
}

const CHUNK_WINDOW_MS = 20 * 60 * 1000 // card: "long transcripts: chunk by ~20 min"
const SUMMARY_CHAR_BUDGET = 2000 // ≤~10 fa lines at the model's own instruction, generous ceiling
const MAX_OUTPUT_TOKENS = 4000 // a whole meeting's worth of items, not live-assist's 3-line nudge
const CALL_TIMEOUT_MS = 120_000 // post-meeting, not time-critical — generous vs. live-assist's 30s
const FUZZY_QUOTE_WORD_OVERLAP = 0.8 // card: "allow a small fuzzy tolerance and document it"
const ASSIGNEE_MATCH_THRESHOLD = 0.6 // names are short; looser than the quote check on purpose

// ── Persian-text normalization (quote matching AND assignee-name
// matching share this — card's own ی/ک، ZWNJ، whitespace، punctuation
// list) ──────────────────────────────────────────────────────────────────
function normalizeForMatch(text: string): string {
  return text
    .replace(/‌/g, ' ') // ZWNJ
    .replace(/[يى]/g, 'ی') // Arabic yeh / alef maksura → Persian yeh
    .replace(/ك/g, 'ک') // Arabic kaf → Persian keheh
    .replace(/[.,!?؟،؛:"'«»()\-_/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/**
 * Anti-hallucination filter (card's own rule): exact normalized substring
 * match first (the common case — the model usually copies verbatim); if
 * that fails, a WORD-OVERLAP fallback over sliding windows of the
 * transcript sized to the quote's own word count ±1, accepting a match at
 * `FUZZY_QUOTE_WORD_OVERLAP` (۸۰٪) overlap — documented tolerance for
 * minor transcription/normalization noise, not for a quote that is mostly
 * invented. A quote of ≤2 words is accepted ONLY on the exact path: a
 * fuzzy word-overlap check on 1–2 words would match almost anything in a
 * long transcript, defeating the filter entirely.
 */
function quoteFoundInTranscript(quote: string, fullNormalized: string, fullWords: string[]): boolean {
  const normalizedQuote = normalizeForMatch(quote)
  if (!normalizedQuote) return false
  if (fullNormalized.includes(normalizedQuote)) return true

  const quoteWords = normalizedQuote.split(' ').filter(Boolean)
  if (quoteWords.length <= 2) return false
  const quoteWordSet = new Set(quoteWords)

  for (const size of [quoteWords.length - 1, quoteWords.length, quoteWords.length + 1]) {
    if (size <= 0) continue
    for (let i = 0; i + size <= fullWords.length; i += 1) {
      let common = 0
      for (let j = i; j < i + size; j += 1) {
        if (quoteWordSet.has(fullWords[j])) common += 1
      }
      if (common / Math.max(quoteWords.length, size) >= FUZZY_QUOTE_WORD_OVERLAP) return true
    }
  }
  return false
}

function nameSimilarity(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.includes(b) || b.includes(a)) return 0.9
  const wa = new Set(a.split(' ').filter(Boolean))
  const wb = new Set(b.split(' ').filter(Boolean))
  if (wa.size === 0 || wb.size === 0) return 0
  let common = 0
  for (const w of wa) if (wb.has(w)) common += 1
  return common / Math.max(wa.size, wb.size)
}

/** "assignee names mapped to workspace Membership (user display name
 * fuzzy), unmapped ⇒ null" — card's own rule. Only `isActive` memberships
 * are candidates (an ex-member can't be assigned a fresh task). */
async function resolveAssigneeMembership(workspaceId: string, name: string | null | undefined): Promise<string | null> {
  const cleaned = name?.trim()
  if (!cleaned) return null
  const target = normalizeForMatch(cleaned)
  if (!target) return null

  const candidates = await db.membership.findMany({
    where: { workspaceId, isActive: true },
    select: { id: true, user: { select: { fullName: true } } },
  })

  let best: { id: string; score: number } | null = null
  for (const c of candidates) {
    const score = nameSimilarity(target, normalizeForMatch(c.user.fullName))
    if (score >= ASSIGNEE_MATCH_THRESHOLD && (!best || score > best.score)) best = { id: c.id, score }
  }
  return best?.id ?? null
}

// ── Jalali due-date parsing — "dueDate? (Jalali text → Date via
// @atlas/persian-date)" ─────────────────────────────────────────────────
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
}

const JALALI_MONTH_NUMBER: Record<string, number> = {
  فروردین: 1,
  اردیبهشت: 2,
  خرداد: 3,
  تیر: 4,
  مرداد: 5,
  شهریور: 6,
  مهر: 7,
  آبان: 8,
  آذر: 9,
  دی: 10,
  بهمن: 11,
  اسفند: 12,
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function jalaliToDate(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  try {
    const { year: gy, month: gm, day: gd } = toGregorian(year, month, day)
    const date = new Date(`${gy}-${pad2(gm)}-${pad2(gd)}T00:00:00+03:30`)
    return isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}

/**
 * Best-effort Jalali text → `Date`. Supports `YYYY/MM/DD` (`/`, `-`, `.`,
 * Latin or Persian digits) and free-word "day + month-name[ + year]" in
 * either order ("۱۰ آبان" / "آبان ۱۰") — spoken Persian uses both, and a
 * meeting's dictated due date is spoken, not typed. A bare day+month with
 * no year takes the YEAR OF THE MEETING ITSELF (`referenceDate`), not
 * today's — "دهم آبان" said mid-meeting means that meeting's own Jalali
 * year. Anything this doesn't recognise ⇒ `null`, never thrown: a due
 * date phrased in a way this parser misses is better left empty than
 * silently wrong.
 */
export function parseJalaliDueDate(raw: string, referenceDate: Date = new Date()): Date | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const numeric = toLatinDigits(trimmed).match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/)
  if (numeric) {
    const [, y, m, d] = numeric
    return jalaliToDate(Number(y), Number(m), Number(d))
  }

  let day: number | null = null
  let month: number | null = null
  let year: number | null = null
  for (const word of trimmed.split(/\s+/)) {
    const latin = toLatinDigits(word)
    if (/^\d+$/.test(latin)) {
      const n = Number(latin)
      if (n > 1300) year = n
      else if (day === null) day = n
      continue
    }
    const cleaned = word.replace(/^ماه/, '').replace(/ماه$/, '')
    if (JALALI_MONTH_NUMBER[cleaned]) month = JALALI_MONTH_NUMBER[cleaned]
  }
  if (day !== null && month !== null) {
    return jalaliToDate(year ?? getJalaliYear(referenceDate), month, day)
  }
  return null
}

// ── transcript chunking + the gateway call itself ───────────────────────
function formatMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${pad2(m)}:${pad2(s)}`
}

function chunkSegments(segments: TranscriptSegment[]): TranscriptSegment[][] {
  if (segments.length === 0) return []
  const chunks: TranscriptSegment[][] = []
  let current: TranscriptSegment[] = []
  let windowStart = segments[0].startMs
  for (const seg of segments) {
    if (seg.startMs - windowStart >= CHUNK_WINDOW_MS && current.length > 0) {
      chunks.push(current)
      current = []
      windowStart = seg.startMs
    }
    current.push(seg)
  }
  if (current.length > 0) chunks.push(current)
  return chunks
}

function formatChunkText(chunk: TranscriptSegment[]): string {
  return chunk.map((s) => `[${formatMs(s.startMs)}] ${s.text}`).join('\n')
}

function extractJsonBlock(raw: string): string {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) return fence[1]
  const first = raw.indexOf('{')
  const last = raw.lastIndexOf('}')
  if (first !== -1 && last !== -1 && last > first) return raw.slice(first, last + 1)
  return raw
}

function parseAnswer<T>(raw: string, schema: z.ZodType<T>): T | null {
  let json: unknown
  try {
    json = JSON.parse(extractJsonBlock(raw))
  } catch {
    console.error('[meetings/extract] model answer was not valid JSON', raw.slice(0, 300))
    return null
  }
  const result = schema.safeParse(json)
  if (!result.success) {
    console.error('[meetings/extract] model answer failed schema validation', result.error.message)
    return null
  }
  return result.data
}

/**
 * Resolves the route exactly like `live-assist.ts`'s own `callAssistLlm`
 * does: one `resolveChatRoute` call decides route+model, `confidential`
 * meetings request `AiRoute.OLLAMA` and refuse (no call, no retry on a
 * different route) if the gateway resolves to anything else.
 */
async function resolveExtractRoute(
  h: HubHeaders,
  confidential: boolean,
  membership: { id: string; role: WorkspaceRole },
): Promise<{ route: AiRoute; model: string | null } | null> {
  const resolved = await resolveChatRoute(h, confidential ? { requestedRoute: AiRoute.OLLAMA } : undefined)
  if (!resolved.ok) {
    console.error('[meetings/extract] route resolution failed', resolved.error)
    return null
  }
  if (confidential && resolved.value.route !== AiRoute.OLLAMA) {
    console.error(`[meetings/extract] confidential meeting resolved to ${resolved.value.route}, not OLLAMA — refusing to call it`)
    return null
  }
  // Route ۱ needs a real station id as `model` (gateway rejects the generic
  // `claude-code-cli`) — same gate as the chat route and live-assist.ts.
  if (resolved.value.route === AiRoute.CLAUDE_CODE_OWNER) {
    const access = await requireRouteOneAccess(membership, null)
    if (!access.ok) {
      console.error(`[meetings/extract] no route-1 access to station ${access.station}`)
      return null
    }
    return { route: resolved.value.route, model: access.station }
  }
  return resolved.value
}

async function callExtractLlm(h: HubHeaders, route: AiRoute, model: string | null, prompt: string): Promise<string | null> {
  const sent = await sendChatMessage(h, {
    idempotencyKey: randomUUID(),
    feature: 'smart-org.meetings.extract',
    messages: [{ role: 'user', content: prompt }],
    model,
    route,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  })
  if (!sent.ok) {
    console.error('[meetings/extract] gateway call failed', sent.error)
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
    console.error('[meetings/extract] gateway stream error', sawError)
    return null
  }
  return text
}

/**
 * Runs every chunk through `buildPrompt`/`schema` in order, carrying the
 * running summary forward chunk-to-chunk (card: "chunk by ~20 min with a
 * running summary, merge"). A single chunk's call failing (bad JSON,
 * gateway error) is logged and SKIPPED, not fatal — the rest of a long
 * meeting still extracts; only a meeting where EVERY chunk failed is a
 * whole-extraction failure (checked by the caller via an empty result).
 */
async function runChunks<T extends { summary: string }>(
  chunks: TranscriptSegment[][],
  h: HubHeaders,
  route: AiRoute,
  model: string | null,
  agenda: string | null,
  buildPrompt: (input: ExtractPromptInput) => string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const answers: T[] = []
  let runningSummary = ''
  for (let i = 0; i < chunks.length; i += 1) {
    const prompt = buildPrompt({
      transcriptChunk: formatChunkText(chunks[i]),
      previousSummary: runningSummary,
      agenda,
      chunkIndex: i,
      totalChunks: chunks.length,
    })
    const raw = await callExtractLlm(h, route, model, prompt)
    if (!raw) continue
    const parsed = parseAnswer(raw, schema)
    if (!parsed) continue
    answers.push(parsed)
    runningSummary = parsed.summary.trim().slice(0, SUMMARY_CHAR_BUDGET)
  }
  return answers
}

// ── per-mode zod schemas ─────────────────────────────────────────────────
const QuotedItemSchema = z.object({
  text: z.string(),
  quote: z.string(),
  quoteTsSec: z.number(),
})

const MeetingAnswerSchema = z.object({
  summary: z.string().optional().default(''),
  decisions: z.array(QuotedItemSchema).max(40).optional().default([]),
  tasks: z
    .array(
      QuotedItemSchema.extend({
        assigneeName: z.string().nullable().optional().default(null),
        targetValue: z.string().nullable().optional().default(null),
        unit: z.string().nullable().optional().default(null),
        dueDate: z.string().nullable().optional().default(null),
        expectedOutput: z.string().nullable().optional().default(null),
      }),
    )
    .max(40)
    .optional()
    .default([]),
  openQuestions: z.array(QuotedItemSchema).max(40).optional().default([]),
})

const ClassTeachAnswerSchema = z.object({
  summary: z.string().optional().default(''),
  studentQuestions: z.array(QuotedItemSchema).max(40).optional().default([]),
  nextSessionSuggestions: z.array(QuotedItemSchema).max(40).optional().default([]),
})

const ClassLearnAnswerSchema = z.object({
  summary: z.string().optional().default(''),
  keyPoints: z.array(z.string()).max(30).optional().default([]),
  vocabulary: z
    .array(z.object({ term: z.string(), meaning: z.string(), quote: z.string(), quoteTsSec: z.number() }))
    .max(40)
    .optional()
    .default([]),
  unansweredQuestions: z.array(QuotedItemSchema).max(40).optional().default([]),
})

// ── public result shape — `pipeline.ts` writes exactly this, in one
// transaction ─────────────────────────────────────────────────────────────
export interface ExtractItemInput {
  kind: MeetingItemKind
  text: string
  quote: string
  quoteTs: number
  assigneeMembershipId?: string | null
  targetValue?: string | null
  unit?: string | null
  dueDate?: Date | null
  expectedOutput?: string | null
}

export interface ExtractTermInput {
  term: string
  detail: string
  atMs: number
}

export type ExtractMeetingResult =
  | { ok: true; summary: string; items: ExtractItemInput[]; terms: ExtractTermInput[]; llmRoute: AiRoute }
  | { ok: false; reason: string }

/**
 * The whole post-meeting extraction pass for one `Meeting`. Never writes
 * to the database — `pipeline.ts` owns the one write transaction so a
 * crash here can never leave half the rows of one extraction committed.
 */
export async function extractMeeting(args: { meeting: Meeting; segments: TranscriptSegment[] }): Promise<ExtractMeetingResult> {
  const { meeting, segments } = args
  if (segments.length === 0) {
    return { ok: false, reason: 'متن رونویسی این جلسه خالی است.' }
  }

  const link = await getWorkspaceAiTenant(meeting.workspaceId)
  if (!link) {
    return { ok: false, reason: 'سازمان کاری این جلسه به هیچ دستیار هوش مصنوعی وصل نیست.' }
  }

  // Same "per-user grant" reasoning `live-assist.ts` gives for standing in
  // with the meeting's own secretary — this background pass has no
  // logged-in caller of its own.
  const secretary = await db.membership.findUnique({
    where: { id: meeting.secretaryMembershipId },
    select: { id: true, userId: true, role: true },
  })
  if (!secretary) {
    return { ok: false, reason: 'دبیر این جلسه پیدا نشد.' }
  }

  const h: HubHeaders = { token: link.token, workspaceId: meeting.workspaceId, subjectRef: secretary.userId }
  const resolved = await resolveExtractRoute(h, meeting.confidential, { id: secretary.id, role: secretary.role })
  if (!resolved) {
    return { ok: false, reason: 'مسیر مدل هوش مصنوعی برای این جلسه تعیین نشد یا رد شد.' }
  }

  const chunks = chunkSegments(segments)
  const fullNormalized = normalizeForMatch(segments.map((s) => s.text).join(' '))
  const fullWords = fullNormalized.split(' ').filter(Boolean)
  const quoteFound = (quote: string) => quoteFoundInTranscript(quote, fullNormalized, fullWords)

  const items: ExtractItemInput[] = []
  const terms: ExtractTermInput[] = []
  let finalSummary = ''

  if (meeting.kind === MeetingKind.MEETING) {
    const answers = await runChunks(chunks, h, resolved.route, resolved.model, meeting.agenda, buildMeetingExtractPrompt, MeetingAnswerSchema)
    if (answers.length === 0) return { ok: false, reason: 'استخراج با مدل هوش مصنوعی برای این جلسه شکست خورد.' }
    finalSummary = answers[answers.length - 1].summary.trim().slice(0, SUMMARY_CHAR_BUDGET)
    for (const answer of answers) {
      for (const d of answer.decisions) {
        if (!quoteFound(d.quote)) continue
        items.push({ kind: MeetingItemKind.DECISION, text: d.text, quote: d.quote, quoteTs: Math.round(d.quoteTsSec * 1000) })
      }
      for (const q of answer.openQuestions) {
        if (!quoteFound(q.quote)) continue
        items.push({ kind: MeetingItemKind.QUESTION, text: q.text, quote: q.quote, quoteTs: Math.round(q.quoteTsSec * 1000) })
      }
      for (const t of answer.tasks) {
        if (!quoteFound(t.quote)) continue
        const assigneeMembershipId = await resolveAssigneeMembership(meeting.workspaceId, t.assigneeName)
        const dueDate = t.dueDate ? parseJalaliDueDate(t.dueDate, meeting.startsAt) : null
        items.push({
          kind: MeetingItemKind.TASK,
          text: t.text,
          quote: t.quote,
          quoteTs: Math.round(t.quoteTsSec * 1000),
          assigneeMembershipId,
          targetValue: t.targetValue ?? null,
          unit: t.unit ?? null,
          dueDate,
          expectedOutput: t.expectedOutput ?? null,
        })
      }
    }
  } else if (meeting.kind === MeetingKind.CLASS_TEACH) {
    const answers = await runChunks(
      chunks,
      h,
      resolved.route,
      resolved.model,
      meeting.agenda,
      buildClassTeachExtractPrompt,
      ClassTeachAnswerSchema,
    )
    if (answers.length === 0) return { ok: false, reason: 'استخراج با مدل هوش مصنوعی برای این کلاس شکست خورد.' }
    finalSummary = answers[answers.length - 1].summary.trim().slice(0, SUMMARY_CHAR_BUDGET)
    for (const answer of answers) {
      // card's own mapping: studentQuestions ⇒ QUESTION, nextSessionSuggestions ⇒ DECISION
      for (const q of answer.studentQuestions) {
        if (!quoteFound(q.quote)) continue
        items.push({ kind: MeetingItemKind.QUESTION, text: q.text, quote: q.quote, quoteTs: Math.round(q.quoteTsSec * 1000) })
      }
      for (const s of answer.nextSessionSuggestions) {
        if (!quoteFound(s.quote)) continue
        items.push({ kind: MeetingItemKind.DECISION, text: s.text, quote: s.quote, quoteTs: Math.round(s.quoteTsSec * 1000) })
      }
    }
  } else {
    // CLASS_LEARN
    const answers = await runChunks(
      chunks,
      h,
      resolved.route,
      resolved.model,
      meeting.agenda,
      buildClassLearnExtractPrompt,
      ClassLearnAnswerSchema,
    )
    if (answers.length === 0) return { ok: false, reason: 'استخراج با مدل هوش مصنوعی برای این کلاس شکست خورد.' }
    const lastSummary = answers[answers.length - 1].summary.trim()
    const keyPoints = answers.flatMap((a) => a.keyPoints).filter((k) => k.trim())
    const bulleted = keyPoints.length > 0 ? `\n\nنکات کلیدی:\n${keyPoints.map((k) => `- ${k.trim()}`).join('\n')}` : ''
    finalSummary = (lastSummary + bulleted).slice(0, SUMMARY_CHAR_BUDGET)
    for (const answer of answers) {
      for (const v of answer.vocabulary) {
        if (!quoteFound(v.quote)) continue
        // `MeetingSuggestion` has no `quote` column (card: "store as
        // MeetingSuggestion kind TERM with detail = meaning, or document
        // why another table" — chosen: TERM, `quote` used only transiently
        // above for the anti-hallucination check, `atMs` is the
        // `quoteTs` analogue already on that table).
        terms.push({ term: v.term, detail: v.meaning, atMs: Math.round(v.quoteTsSec * 1000) })
      }
      for (const q of answer.unansweredQuestions) {
        if (!quoteFound(q.quote)) continue
        items.push({ kind: MeetingItemKind.QUESTION, text: q.text, quote: q.quote, quoteTs: Math.round(q.quoteTsSec * 1000) })
      }
    }
  }

  return { ok: true, summary: finalSummary, items, terms, llmRoute: resolved.route }
}
