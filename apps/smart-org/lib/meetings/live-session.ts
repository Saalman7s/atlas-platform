// lib/meetings/live-session.ts — the per-meeting live-session state this
// card's PACK row asks for ("Store transcriber sessionId per meeting in
// memory (module Map) — no schema change; restart ⇒ reopen"). Everything
// here is in-process memory, deliberately: a restart loses it, and the
// next chunk for that meeting just opens a fresh service session — never
// a crash, never a 500.
//
// §۲.۲'s lag rule lives here too: "اگر lagMs > ۲۰s، API تکه‌ی میانی را رد
// می‌کند" — the API (this module) skips sending the chunk to the service
// AT ALL once it is more than 20s behind, rather than piling more decode
// work onto an already-lagging live session (`live.py`'s own عیب ۲).
import { createLiveTranscriberClient, LiveTranscriberError, type LiveChunkResult } from './live-client'
import { transcriberToken, transcriberUrl } from './config'

const IDLE_TIMEOUT_MS = 55_000 // service closes an idle session at 60s (§۲.۲) — reopen slightly before that, not after
const LAG_SKIP_THRESHOLD_MS = 20_000

interface SessionState {
  sessionId: string
  model: string
  lastLagMs: number | null
  lastActivity: number
}

const sessions = new Map<string, SessionState>()

function client() {
  return createLiveTranscriberClient({ url: transcriberUrl(), token: transcriberToken() })
}

/** Opens a NEW service session for this meeting, replacing whatever was
 * tracked before (if anything) — used both for the first chunk/`live/start`
 * and for a transparent reopen after the tracked session turned out to be
 * gone. Deliberately does not try to detect "is there already a live
 * session" on the service side beyond what the 409 `live_busy` the
 * service itself returns already tells the caller (only one at a time,
 * service-wide — §۲). */
async function openSession(meetingId: string): Promise<SessionState> {
  const started = await client().start()
  const state: SessionState = { sessionId: started.sessionId, model: started.model, lastLagMs: null, lastActivity: Date.now() }
  sessions.set(meetingId, state)
  return state
}

/** Returns the tracked session for this meeting, opening one if there is
 * none or the tracked one has gone idle long enough that the service will
 * have already dropped it (§۲.۲: "بی تکه به مدت ۶۰s ⇒ نشست بسته"). */
export async function ensureSession(meetingId: string): Promise<SessionState> {
  const existing = sessions.get(meetingId)
  if (existing && Date.now() - existing.lastActivity < IDLE_TIMEOUT_MS) return existing
  return openSession(meetingId)
}

export function peekLagMs(meetingId: string): number | null {
  return sessions.get(meetingId)?.lastLagMs ?? null
}

/** §۲.۲'s skip rule — call BEFORE doing any work for a chunk that isn't
 * already a stored duplicate. `true` means: do not forward this chunk to
 * the transcriber at all. */
export function shouldSkipForLag(meetingId: string): boolean {
  const lag = peekLagMs(meetingId)
  return lag !== null && lag > LAG_SKIP_THRESHOLD_MS
}

/**
 * Sends one chunk, opening a session first if none is tracked, and
 * transparently reopening — once — if the service answers 404 (its
 * session died: idle timeout, service restart, or a race with another
 * caller). A SECOND 404 after that reopen is a real failure, surfaced to
 * the caller as-is rather than retried forever.
 */
export async function sendLiveChunk(meetingId: string, seq: number, pcm: Buffer): Promise<LiveChunkResult> {
  let state = await ensureSession(meetingId)
  try {
    const result = await client().sendChunk(state.sessionId, seq, pcm)
    state.lastLagMs = result.lagMs
    state.lastActivity = Date.now()
    return result
  } catch (error) {
    if (error instanceof LiveTranscriberError && error.status === 404) {
      sessions.delete(meetingId)
      state = await openSession(meetingId)
      const result = await client().sendChunk(state.sessionId, seq, pcm)
      state.lastLagMs = result.lagMs
      state.lastActivity = Date.now()
      return result
    }
    throw error
  }
}

/** Idempotent — closing a meeting with no tracked session (never started,
 * or already closed) is a no-op, not an error. */
export async function closeSession(meetingId: string): Promise<void> {
  const state = sessions.get(meetingId)
  sessions.delete(meetingId)
  if (!state) return
  try {
    await client().close(state.sessionId)
  } catch (error) {
    console.error(`[meetings/live-session] failed to close service session for meeting ${meetingId}`, error)
  }
}

/** Test-only escape hatch — the check script needs to assert on/seed this
 * module's otherwise-private state without reaching into module internals
 * via a hack. Never imported by route code. */
export const __testing = {
  sessions,
  LAG_SKIP_THRESHOLD_MS,
}
