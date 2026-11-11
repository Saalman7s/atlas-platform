// lib/meetings/transcript-job.ts — card 6's second-pass job tracker.
//
// 🔴 Card 7's own instruction: card 6 (`services/transcriber`'s `/jobs`
// queue + this module) is being built in PARALLEL, right now, in another
// session. This file did not exist when card 7 started (`git log` on this
// path was empty), so this is the MINIMAL STUB card 7's own card text asks
// for — exactly the signature `pipeline.ts` is written against, nothing
// more. Card 6 replaces this file's body; keep the two exported function
// signatures (or update every caller in the same commit), and ideally keep
// the `__testing` escape hatch below too — `__checks__/extract.check.ts`
// uses it to drive the `TRANSCRIBING` branch of `pipeline.ts` deterministic-
// ally without a real queue/worker, the same posture `live-assist.ts`'s own
// `__testing` export already has in this app.
//
// In-memory only, one process — correct for "a stub", wrong for a real
// queue that must survive a restart; card 6's real implementation almost
// certainly persists this in Prisma or re-derives it from the transcriber
// service's own `/jobs/:id` (services/transcriber README's job contract).
export type TranscriptJobState = 'queued' | 'waiting_memory' | 'waiting_live' | 'running' | 'done' | 'failed'

export interface TranscriptJobRecord {
  jobId: string
  state: TranscriptJobState
  transcriptKey?: string
}

const jobs = new Map<string, TranscriptJobRecord>()

let jobCounter = 0

/** Starts (or restarts) the second-pass job for `meetingId`. Card 6 owns
 * the real queueing/worker-memory-guard logic; this stub just records a
 * fresh `queued` job so `pipeline.ts` has something to poll. */
export async function startTranscriptJob(meetingId: string): Promise<{ jobId: string }> {
  jobCounter += 1
  const jobId = `stub-job-${jobCounter}`
  jobs.set(meetingId, { jobId, state: 'queued' })
  return { jobId }
}

/** `null` ⇒ no job was ever started for this meeting (card 6's real
 * version presumably treats this the same way `pipeline.ts` does: nothing
 * to advance). */
export async function getTranscriptJob(meetingId: string): Promise<TranscriptJobRecord | null> {
  return jobs.get(meetingId) ?? null
}

/** Test-only escape hatch — same posture as `live-assist.ts`'s own
 * `__testing` export. Lets a check drive this stub's state directly
 * instead of simulating a real worker. */
export const __testing = { jobs }
