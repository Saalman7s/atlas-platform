// lib/meetings/pipeline.ts — SMO-M49 card 7's state-machine driver: moves
// a `Meeting` through `TRANSCRIBING → EXTRACTING → REVIEW`, or to `FAILED`
// on any step's failure. `POST /api/meetings/[id]/pipeline` is the only
// caller; the review UI (card 8) polls that route.
//
// 🔴 `lib/meetings/transcript-job.ts` (card 6) is being built in PARALLEL
// right now and had not committed anything when this card started — see
// that file's own header for the stub this card had to create against the
// shared signature. Replace its body without breaking the signature (or
// update this file's import alongside it).
//
// Idempotent by STATUS, not by re-checking for existing rows: `advanceMeeting`
// only ever acts on `TRANSCRIBING` or `EXTRACTING` — every other status
// (`LIVE`, `UPLOADED`, `REVIEW`, `APPROVED`, `FAILED`) is echoed back
// UNCHANGED. A second call after a meeting has already reached `REVIEW`
// therefore never re-extracts, so it can never duplicate `MeetingItem`
// rows — the one DB write (items + terms + summary + status) happens
// inside a single `$transaction`, so even a crash mid-write leaves
// `EXTRACTING` with nothing committed yet, not a half-written `REVIEW`.
import { z } from 'zod'
import { S3Service } from '@atlas/s3'
import { db, MeetingStatus, MeetingSuggestionKind, type Meeting } from '@/lib/db'
import { getTranscriptJob } from './transcript-job'
import { extractMeeting, type TranscriptSegment } from './extract'

// ── MinIO: transcript.json (card 6's second-pass output) ───────────────
//
// 🔴 Explicit env only, same rule `lib/voice/archive.ts`'s own header
// states for its bucket: a silent fallback to `minioadmin`/`localhost`
// would mean "looks fine in dev" while actually reading the wrong MinIO in
// a shared environment. Not importing that file's `requireEnv`/service
// cache — it owns a DIFFERENT bucket's lifecycle (`voiceBucket()`,
// retention), and this card's bucket/retention is card 10's concern, not
// this one's; a 4-line local duplicate is cleaner than borrowing a
// same-named helper from an unrelated feature.
const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`lib/meetings/pipeline: ${name} تنظیم نشده است.`)
  }
  return value
}

let cachedS3: S3Service | null = null
function s3(): S3Service {
  if (cachedS3) return cachedS3
  cachedS3 = new S3Service({
    endPoint: requireEnv('SMART_ORG_S3_ENDPOINT'),
    port: process.env.SMART_ORG_S3_PORT ? Number(process.env.SMART_ORG_S3_PORT) : undefined,
    useSSL: process.env.SMART_ORG_S3_USE_SSL === 'true',
    accessKey: requireEnv('SMART_ORG_S3_ACCESS_KEY'),
    secretKey: requireEnv('SMART_ORG_S3_SECRET_KEY'),
    region: process.env.SMART_ORG_S3_REGION,
  })
  return cachedS3
}

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

/** Tolerates a `transcriptKey` handed back with the bucket name as its
 * own leading path segment — an easy mismatch between this card and card
 * 6's real writer, built in parallel without having agreed the exact key
 * shape. Stripped defensively so a lookup never 404s on a harmless prefix
 * echo. */
function normalizeTranscriptKey(key: string): string {
  return key.startsWith(`${MEETINGS_BUCKET}/`) ? key.slice(MEETINGS_BUCKET.length + 1) : key
}

const TranscriptSegmentSchema = z.object({
  startMs: z.number(),
  endMs: z.number(),
  text: z.string(),
})

/**
 * 🔴 Assumption flagged for card 6 to confirm/correct: this `{startMs,
 * endMs, text}[]` envelope is the SAME shape every other transcript-bearing
 * surface in this app already uses — `MeetingLiveSegment` rows, the live
 * transcriber's own `/live/:id/chunk` response (`live-chunk.ts`) — chosen
 * for consistency with that convention, not because card 6's actual
 * `transcript.json` writer has been read yet (it didn't exist when this
 * card started). `.passthrough()` on the envelope tolerates extra fields
 * (model name, `durationSec`, …) without this parse breaking on them.
 */
const TranscriptJsonSchema = z.object({ segments: z.array(TranscriptSegmentSchema) }).passthrough()

async function loadTranscript(transcriptKey: string): Promise<TranscriptSegment[] | null> {
  try {
    const stream = await s3().download(MEETINGS_BUCKET, normalizeTranscriptKey(transcriptKey))
    const buf = await streamToBuffer(stream)
    const json = JSON.parse(buf.toString('utf8'))
    const parsed = TranscriptJsonSchema.safeParse(json)
    if (!parsed.success) {
      console.error('[meetings/pipeline] transcript.json failed schema validation', parsed.error.message)
      return null
    }
    return parsed.data.segments
  } catch (error) {
    console.error(`[meetings/pipeline] failed to load transcript ${transcriptKey}`, error)
    return null
  }
}

// ── the state machine ────────────────────────────────────────────────────
export interface AdvanceMeetingResult {
  status: MeetingStatus
  /** Persian — present only when THIS call is the one that moved the
   * meeting to `FAILED`. Not persisted (no column for it — see this
   * file's report for why `Meeting.summary` was deliberately NOT reused:
   * `live-assist.ts` already owns that field for the running live
   * summary, and overwriting it with a failure reason would destroy it).
   * The route returns it to the caller that triggered the failure; a
   * later poll just sees `FAILED` with no reason, same as every other
   * terminal status. */
  reason?: string
}

async function markFailed(meetingId: string): Promise<MeetingStatus> {
  const updated = await db.meeting.update({ where: { id: meetingId }, data: { status: MeetingStatus.FAILED } })
  return updated.status
}

async function runExtraction(meeting: Meeting): Promise<AdvanceMeetingResult> {
  if (!meeting.transcriptKey) {
    return { status: await markFailed(meeting.id), reason: 'برای این جلسه کلید رونویسی پاس دوم ثبت نشده است.' }
  }

  const segments = await loadTranscript(meeting.transcriptKey)
  if (!segments || segments.length === 0) {
    return { status: await markFailed(meeting.id), reason: 'متن پاس دوم این جلسه خوانده نشد یا خالی بود.' }
  }

  const result = await extractMeeting({ meeting, segments })
  if (!result.ok) {
    return { status: await markFailed(meeting.id), reason: result.reason }
  }

  const updated = await db.$transaction(async (tx) => {
    if (result.items.length > 0) {
      await tx.meetingItem.createMany({
        data: result.items.map((item) => ({
          meetingId: meeting.id,
          kind: item.kind,
          text: item.text,
          quote: item.quote,
          quoteTs: item.quoteTs,
          assigneeMembershipId: item.assigneeMembershipId ?? null,
          targetValue: item.targetValue ?? null,
          unit: item.unit ?? null,
          dueDate: item.dueDate ?? null,
          expectedOutput: item.expectedOutput ?? null,
        })),
      })
    }
    if (result.terms.length > 0) {
      await tx.meetingSuggestion.createMany({
        data: result.terms.map((t) => ({
          meetingId: meeting.id,
          kind: MeetingSuggestionKind.TERM,
          text: t.term,
          detail: t.detail,
          atMs: t.atMs,
        })),
      })
    }
    return tx.meeting.update({
      where: { id: meeting.id },
      data: { summary: result.summary, llmRoute: result.llmRoute, status: MeetingStatus.REVIEW },
    })
  })

  return { status: updated.status }
}

/**
 * Advances one meeting's pipeline by exactly as much as it can in one
 * call — including, when the second-pass job is already `done`, running
 * the FULL extraction synchronously (not just the `TRANSCRIBING →
 * EXTRACTING` transition) so a single `POST /pipeline` can take a meeting
 * all the way to `REVIEW` or `FAILED`. `null` ⇒ the meeting does not
 * exist (a concurrent delete between the route's own access check and
 * this call, since access is checked by the caller, not here).
 */
export async function advanceMeeting(meetingId: string): Promise<AdvanceMeetingResult | null> {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } })
  if (!meeting) return null

  if (meeting.status === MeetingStatus.TRANSCRIBING) {
    const job = await getTranscriptJob(meetingId)
    if (!job || job.state === 'queued' || job.state === 'waiting_memory' || job.state === 'waiting_live' || job.state === 'running') {
      return { status: meeting.status }
    }
    if (job.state === 'failed') {
      return { status: await markFailed(meetingId), reason: 'پاس دوم رونویسی این جلسه شکست خورد.' }
    }
    // job.state === 'done'
    if (!job.transcriptKey) {
      console.error(`[meetings/pipeline] job for meeting ${meetingId} is done but carries no transcriptKey`)
      return { status: await markFailed(meetingId), reason: 'پاس دوم رونویسی بدون خروجی به پایان رسید.' }
    }
    const moved = await db.meeting.update({
      where: { id: meetingId },
      data: { status: MeetingStatus.EXTRACTING, transcriptKey: job.transcriptKey },
    })
    return runExtraction(moved)
  }

  if (meeting.status === MeetingStatus.EXTRACTING) {
    return runExtraction(meeting)
  }

  // LIVE, UPLOADED, REVIEW, APPROVED, FAILED: nothing to advance — in
  // particular REVIEW/APPROVED/FAILED must be a no-op, not a retry, so a
  // repeated poll or a retried POST never re-extracts.
  return { status: meeting.status }
}
