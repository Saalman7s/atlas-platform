// lib/meetings/live-client.ts — the ONLY place in this app that talks to
// the transcriber service's LIVE-SESSION endpoints (`services/transcriber`
// card ۱, built in parallel with this card — coded against the contract
// this card's own PACK row specifies, not against whatever partial state
// that service happens to be in right now).
//
// Contract:
//   POST   /live              {model?, threads?}        ⇒ {sessionId, model}
//   POST   /live/:id/chunk?seq=N   raw PCM s16le mono 16kHz ⇒ {segments, processingMs, lagMs}
//   DELETE /live/:id
// Errors: 409 `live_busy` (one live session service-wide), 503
// `insufficient_memory`/`model_unavailable`, 404 unknown session — mirrors
// `@atlas/voice/server`'s `createTranscriberClient` error shape 1:1 (same
// service, same bearer-token loopback pattern), but this is a SEPARATE,
// stateful contract (`/live/**`, not `/transcribe`), so it is its own
// client, not a call into that package.
export interface LiveSegment {
  startMs: number
  endMs: number
  text: string
}

export interface LiveStartResult {
  sessionId: string
  model: string
}

export interface LiveChunkResult {
  segments: LiveSegment[]
  processingMs: number
  lagMs: number
}

/** Mirrors the service's own live-session error codes 1:1, plus
 * `upstream_error` for anything else (unreachable, non-JSON, unexpected
 * status, or unconfigured). */
export class LiveTranscriberError extends Error {
  code: string
  status: number
  constructor(code: string, status: number, message: string) {
    super(message)
    this.name = 'LiveTranscriberError'
    this.code = code
    this.status = status
  }
}

export interface LiveTranscriberClientConfig {
  url: string | null | undefined
  token: string | null | undefined
}

export interface LiveTranscriberClient {
  start(opts?: { model?: string; threads?: number }, signal?: AbortSignal): Promise<LiveStartResult>
  sendChunk(sessionId: string, seq: number, pcm: Buffer, signal?: AbortSignal): Promise<LiveChunkResult>
  close(sessionId: string, signal?: AbortSignal): Promise<void>
}

function statusToCode(status: number, bodyError: string | undefined): string {
  if (bodyError) return bodyError
  if (status === 409) return 'live_busy'
  if (status === 404) return 'session_not_found'
  if (status === 503) return 'insufficient_memory'
  return 'upstream_error'
}

async function parseErrorBody(res: Response): Promise<{ error?: string; message?: string } | null> {
  return (await res.json().catch(() => null)) as { error?: string; message?: string } | null
}

export function createLiveTranscriberClient(config: LiveTranscriberClientConfig): LiveTranscriberClient {
  const base = config.url
  const token = config.token

  function requireBase(): string {
    if (!base || !token) {
      throw new LiveTranscriberError('upstream_error', 503, 'سرویس رونویسی زنده تنظیم نشده است.')
    }
    return base.replace(/\/+$/, '')
  }

  function headers(extra?: Record<string, string>): Record<string, string> {
    return { authorization: `Bearer ${token}`, ...extra }
  }

  return {
    async start(opts, signal) {
      const url = new URL('/live', requireBase())
      let res: Response
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: headers({ 'content-type': 'application/json' }),
          body: JSON.stringify(opts ?? {}),
          signal,
          cache: 'no-store',
        })
      } catch (error) {
        throw new LiveTranscriberError(
          'upstream_error',
          502,
          error instanceof Error ? error.message : 'سرویس رونویسی زنده پاسخ نداد.',
        )
      }
      if (!res.ok) {
        const body = await parseErrorBody(res)
        throw new LiveTranscriberError(
          statusToCode(res.status, body?.error),
          res.status,
          body?.message || `سرویس رونویسی زنده با وضعیت ${res.status} پاسخ داد.`,
        )
      }
      const data = (await res.json().catch(() => null)) as LiveStartResult | null
      if (!data || typeof data.sessionId !== 'string') {
        throw new LiveTranscriberError('upstream_error', 502, 'پاسخ شروع نشست زنده نامعتبر بود.')
      }
      return data
    },

    async sendChunk(sessionId, seq, pcm, signal) {
      const url = new URL(`/live/${encodeURIComponent(sessionId)}/chunk`, requireBase())
      url.searchParams.set('seq', String(seq))
      let res: Response
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: headers({ 'content-type': 'application/octet-stream' }),
          // see `@atlas/voice/server`'s identical `Blob` wrap for why: a
          // `Buffer` isn't in lib.dom.d.ts's `BodyInit` union, even though
          // Node's undici accepts it at runtime.
          body: new Blob([new Uint8Array(pcm)]),
          signal,
          cache: 'no-store',
        })
      } catch (error) {
        throw new LiveTranscriberError(
          'upstream_error',
          502,
          error instanceof Error ? error.message : 'سرویس رونویسی زنده پاسخ نداد.',
        )
      }
      if (!res.ok) {
        const body = await parseErrorBody(res)
        throw new LiveTranscriberError(
          statusToCode(res.status, body?.error),
          res.status,
          body?.message || `سرویس رونویسی زنده با وضعیت ${res.status} پاسخ داد.`,
        )
      }
      const data = (await res.json().catch(() => null)) as LiveChunkResult | null
      if (!data || !Array.isArray(data.segments)) {
        throw new LiveTranscriberError('upstream_error', 502, 'پاسخ تکه‌ی رونویسی زنده نامعتبر بود.')
      }
      return data
    },

    async close(sessionId, signal) {
      const url = new URL(`/live/${encodeURIComponent(sessionId)}`, requireBase())
      try {
        const res = await fetch(url, { method: 'DELETE', headers: headers(), signal, cache: 'no-store' })
        // A session the service already dropped (idle timeout, restart) is
        // not an error from the caller's point of view — closing something
        // already closed is the no-op it looks like.
        if (!res.ok && res.status !== 404) {
          const body = await parseErrorBody(res)
          throw new LiveTranscriberError(
            statusToCode(res.status, body?.error),
            res.status,
            body?.message || `سرویس رونویسی زنده با وضعیت ${res.status} پاسخ داد.`,
          )
        }
      } catch (error) {
        if (error instanceof LiveTranscriberError) throw error
        // Network-level failure closing a session we're abandoning anyway
        // — log-worthy for the caller, never worth throwing and blocking
        // e.g. `live/stop` from finishing.
        throw new LiveTranscriberError(
          'upstream_error',
          502,
          error instanceof Error ? error.message : 'سرویس رونویسی زنده پاسخ نداد.',
        )
      }
    },
  }
}
