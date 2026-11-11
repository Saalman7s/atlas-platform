// lib/meetings/transcript-job.ts — SMO-M49 card 6's real second-pass job
// tracker, replacing card 7's own minimal stub (see git history on this
// file for that version's header — the signature and the `__testing.jobs`
// hook it asked to keep are both still here unchanged, so
// `pipeline.ts` and `__checks__/extract.check.ts` need no changes).
//
// In-memory `Map<meetingId, TranscriptJobRecord>`, same posture
// `lib/meetings/live-session.ts` already uses for this app's OTHER
// transcriber-service mapping ("in-process memory, deliberately: a
// restart loses it... never a crash, never a 500"): the one thing this
// app persists across a restart is the externalJobId→state mapping
// `services/transcriber`'s own `jobs-state.json` keeps on ITS side, so a
// lost in-memory record here just means the next `getTranscriptJob` call
// has nothing to poll against — `pipeline.ts`'s `advanceMeeting` already
// treats "no job" as "nothing to advance yet", not an error. A future
// card can promote this to a DB column (`Meeting` has no such column
// today, and that schema is not this card's to change) if a real restart
// mid-job turns out to matter in practice.
import { transcriberToken, transcriberUrl } from './config'

export type TranscriptJobState = 'queued' | 'waiting_memory' | 'waiting_live' | 'running' | 'done' | 'failed'

export interface TranscriptJobRecord {
  jobId: string
  state: TranscriptJobState
  transcriptKey?: string
}

/** Internal bookkeeping alongside the public shape above — never leaked
 * to a caller of `getTranscriptJob`/`__testing.jobs` reads, but harmless
 * on a test-injected record (`extract.check.ts` sets plain
 * `TranscriptJobRecord` literals, which simply lack these optional
 * fields — `pollExternal` below treats "no `externalJobId`" as "nothing
 * to poll", returning the record exactly as the test set it). */
interface InternalJobRecord extends TranscriptJobRecord {
  externalJobId?: string
  bucket?: string
  prefix?: string
}

const jobs = new Map<string, InternalJobRecord>()

export class TranscriptJobError extends Error {
  code: string
  status: number
  constructor(code: string, status: number, message: string) {
    super(message)
    this.name = 'TranscriptJobError'
    this.code = code
    this.status = status
  }
}

const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'
/** Omitted from the request body unless set — the service's own
 * `/jobs` defaults to `fa-large` (card's "پاس دوم همیشه fa-large")
 * when `model` is absent, so this env only exists for an operator who
 * needs to override that on a specific deployment. */
const JOB_MODEL = process.env.SMART_ORG_TRANSCRIBER_JOB_MODEL || undefined

function jobsPrefix(meetingId: string): string {
  // Deliberately NOT `Meeting.audioPrefix` (`smart-org-meetings/<id>/`) —
  // see storage.ts's own header for why that field would double the
  // bucket name into the key once combined with a separate `bucket`
  // field on the job request.
  return `${meetingId}/`
}

/**
 * Starts the second-pass job for `meetingId` against `services/transcriber`'s
 * `POST /jobs`. Throws `TranscriptJobError`:
 *   - `not_configured` (503) — `SMART_ORG_TRANSCRIBER_URL`/`_TOKEN` unset
 *   - `jobs_unavailable` (404) — the service is deployed WITHOUT card 6's
 *     `/jobs` route yet (an older build) — the finish route's own job to
 *     turn this into "leave status UPLOADED, clear Persian message", not
 *     this module's
 *   - `upstream_error` (502/whatever status) — unreachable, or answered
 *     something this module doesn't recognise
 */
export async function startTranscriptJob(meetingId: string): Promise<{ jobId: string }> {
  const base = transcriberUrl()
  const token = transcriberToken()
  if (!base || !token) {
    throw new TranscriptJobError('not_configured', 503, 'سرویس رونویسی روی این سامانه تنظیم نشده است.')
  }

  const bucket = MEETINGS_BUCKET
  const prefix = jobsPrefix(meetingId)
  const url = new URL('/jobs', base.replace(/\/+$/, ''))

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ bucket, prefix, ...(JOB_MODEL ? { model: JOB_MODEL } : {}) }),
      cache: 'no-store',
    })
  } catch (error) {
    throw new TranscriptJobError(
      'upstream_error',
      502,
      error instanceof Error ? error.message : 'سرویس رونویسی پاسخ نداد.',
    )
  }

  if (res.status === 404) {
    throw new TranscriptJobError('jobs_unavailable', 404, 'سرویس رونویسی هنوز نسخهٔ پاس دوم را ندارد.')
  }
  const body = (await res.json().catch(() => null)) as { jobId?: string; error?: string; message?: string } | null
  if (!res.ok || !body || typeof body.jobId !== 'string') {
    throw new TranscriptJobError(
      body?.error || 'upstream_error',
      res.status,
      body?.message || `سرویس رونویسی با وضعیت ${res.status} پاسخ داد.`,
    )
  }

  jobs.set(meetingId, { jobId: body.jobId, state: 'queued', externalJobId: body.jobId, bucket, prefix })
  return { jobId: body.jobId }
}

interface ServiceJobBody {
  state?: string
  outputKeys?: { json?: string }
  error?: string
}

/** One `GET /jobs/:id` round trip, folded into `record` in place. Never
 * throws — a transient poll failure (service restarting, network blip)
 * just leaves `record` exactly as it was; `pipeline.ts`'s own caller has
 * no try/catch around `getTranscriptJob`, so this module owns never
 * surfacing one. */
async function pollExternal(record: InternalJobRecord): Promise<void> {
  const base = transcriberUrl()
  const token = transcriberToken()
  if (!base || !token || !record.externalJobId) return

  let res: Response
  try {
    res = await fetch(new URL(`/jobs/${encodeURIComponent(record.externalJobId)}`, base.replace(/\/+$/, '')), {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
  } catch (error) {
    console.error(`[meetings/transcript-job] poll failed for job ${record.externalJobId}`, error)
    return
  }
  const body = (await res.json().catch(() => null)) as ServiceJobBody | null
  if (!res.ok || !body || typeof body.state !== 'string') {
    console.error(`[meetings/transcript-job] poll for job ${record.externalJobId} answered ${res.status}`)
    return
  }

  const validStates: TranscriptJobState[] = ['queued', 'waiting_memory', 'waiting_live', 'running', 'done', 'failed']
  if (!(validStates as string[]).includes(body.state)) {
    console.error(`[meetings/transcript-job] unknown job state "${body.state}" for ${record.externalJobId}`)
    return
  }
  record.state = body.state as TranscriptJobState
  if (record.state === 'done') {
    record.transcriptKey = body.outputKeys?.json || `${record.prefix}transcript.json`
  }
}

const TERMINAL: ReadonlySet<TranscriptJobState> = new Set(['done', 'failed'])

/** `null` ⇒ no job was ever started for this meeting. A terminal record
 * (including one a test injected directly via `__testing.jobs`) is
 * returned as-is, without a poll — once `done`/`failed` the external
 * service's own state can never change it back, and this also keeps
 * `extract.check.ts`'s hand-set `{ state: 'done', transcriptKey }`
 * fixtures stable (they carry no `externalJobId`, so a poll attempt
 * would be a no-op anyway, but skipping it entirely avoids a pointless
 * fetch on every check assertion). */
export async function getTranscriptJob(meetingId: string): Promise<TranscriptJobRecord | null> {
  const record = jobs.get(meetingId)
  if (!record) return null
  if (!TERMINAL.has(record.state)) {
    await pollExternal(record)
  }
  return { jobId: record.jobId, state: record.state, transcriptKey: record.transcriptKey }
}

/** Test-only escape hatch — same posture as `live-assist.ts`'s own
 * `__testing` export, and the same `jobs` name card 7's stub already
 * exposed, so `extract.check.ts` needs no changes. */
export const __testing = { jobs }
