// lib/meetings/live-chunk.ts — storage for one `/live/chunk` call: idempotent
// MeetingLiveSegment rows, the §۲.۲ lag-skip gate, and the live-assist
// notify hook. The ONE place `app/api/meetings/[id]/live/chunk/route.ts`
// calls into — the route itself does auth/access/status checks and body
// reading only.
//
// Idempotency is per `seq`, not per `(seq, startMs)` (the schema's unique
// key): "duplicate chunk" means this `seq` was already turned into zero or
// more rows by an earlier call (same chunk resent — a client retry after a
// response that never arrived, or the browser's own 10s loop firing twice
// for the same window). A SECOND call for that `seq` never re-calls the
// transcriber or live-assist — it replays exactly what was stored the
// first time, which is also why `notifyChunkStored` below only ever runs
// on the branch that just inserted brand-new rows.
import { db, type Meeting, type MeetingLiveSegment } from '@/lib/db'
import { peekLagMs, sendLiveChunk, shouldSkipForLag } from './live-session'
import { notifyChunkStored } from './live-assist'

const PCM_SAMPLE_RATE_HZ = 16_000
const PCM_BYTES_PER_SAMPLE = 2 // s16le mono — §۲ "AudioWorklet ⇒ PCM16 مونو ۱۶kHz"

/** Exact duration from the byte count — never guessed from the nominal
 * ~10s chunk size, so a short last chunk (or a client that sends a
 * slightly different window) still gets a correct `endMs`. */
function pcmDurationMs(byteLength: number): number {
  return Math.round((byteLength / PCM_BYTES_PER_SAMPLE / PCM_SAMPLE_RATE_HZ) * 1000)
}

function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export interface StoreLiveChunkResult {
  segments: MeetingLiveSegment[]
  lagMs: number | null
  /** `true` when this `seq` produced no transcript — either because it was
   * dropped by the §۲.۲ lag gate (a fresh gap row, this call) or because an
   * earlier call already recorded it as a gap (the idempotent replay). */
  skipped: boolean
}

async function lastEndMs(meetingId: string): Promise<number> {
  const last = await db.meetingLiveSegment.findFirst({
    where: { meetingId },
    orderBy: [{ seq: 'desc' }, { endMs: 'desc' }],
    select: { endMs: true },
  })
  return last?.endMs ?? 0
}

async function storedForSeq(meetingId: string, seq: number): Promise<MeetingLiveSegment[]> {
  return db.meetingLiveSegment.findMany({ where: { meetingId, seq }, orderBy: { startMs: 'asc' } })
}

/**
 * Stores one chunk's worth of transcript for `meeting`, or records it as a
 * gap, and tells `live-assist.ts` about any new words. Never throws for a
 * transcriber-side failure that `storeLiveChunk`'s caller can recover from
 * by retrying — `sendLiveChunk`'s `LiveTranscriberError` propagates as-is so
 * the route can map it to the matching `MeetingApiError` (`errors.ts`'s
 * `meetingApiErrorFromLiveTranscriber`).
 */
export async function storeLiveChunk(meeting: Meeting, seq: number, pcm: Buffer): Promise<StoreLiveChunkResult> {
  const existing = await storedForSeq(meeting.id, seq)
  if (existing.length > 0) {
    return { segments: existing, lagMs: peekLagMs(meeting.id), skipped: existing.every((s) => s.gap) }
  }

  // §۲.۲: "اگر lagMs > ۲۰s ... API تکه‌ی میانی را رد می‌کند" — dropped
  // BEFORE ever reaching the transcriber, recorded as a `gap` row so the UI
  // can show a hole in the timeline instead of silently losing time.
  if (shouldSkipForLag(meeting.id)) {
    const start = await lastEndMs(meeting.id)
    const end = start + pcmDurationMs(pcm.length)
    await db.meetingLiveSegment.createMany({
      data: [{ meetingId: meeting.id, seq, startMs: start, endMs: end, text: '', gap: true }],
      skipDuplicates: true,
    })
    return { segments: await storedForSeq(meeting.id, seq), lagMs: peekLagMs(meeting.id), skipped: true }
  }

  const result = await sendLiveChunk(meeting.id, seq, pcm)
  if (result.segments.length === 0) {
    // Genuine silence — not a gap (nothing was dropped, the model simply
    // had nothing to transcribe). No row to insert; a resend of this same
    // silent `seq` just repeats the same no-op call, which is observably
    // idempotent even though it isn't short-circuited above.
    return { segments: [], lagMs: result.lagMs, skipped: false }
  }

  await db.meetingLiveSegment.createMany({
    data: result.segments.map((s) => ({
      meetingId: meeting.id,
      seq,
      startMs: s.startMs,
      endMs: s.endMs,
      text: s.text,
      gap: false,
    })),
    skipDuplicates: true,
  })
  const stored = await storedForSeq(meeting.id, seq)

  const newWordCount = result.segments.reduce((sum, s) => sum + countWords(s.text), 0)
  notifyChunkStored(meeting, newWordCount)

  return { segments: stored, lagMs: result.lagMs, skipped: false }
}

/** `GET .../live/suggestions` also returns segments newer than the seq the
 * client already has — the reconnect path documented on that route: a
 * client that lost its WebSocket-less polling loop for a while asks for
 * both "suggestions after <ts>" and "segments after <seq>" in one call
 * instead of replaying every chunk's own response. */
export async function listSegmentsAfterSeq(meetingId: string, afterSeq: number): Promise<MeetingLiveSegment[]> {
  return db.meetingLiveSegment.findMany({
    where: { meetingId, seq: { gt: afterSeq } },
    orderBy: [{ seq: 'asc' }, { startMs: 'asc' }],
  })
}
