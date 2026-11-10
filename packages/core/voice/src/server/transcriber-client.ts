// src/server/transcriber-client.ts — @atlas/voice/server. The ONLY place in
// this package that talks to an external transcriber HTTP service (the
// same shape smart-org's lib/console/client.ts uses for session-console).
//
// 🔴 No `process.env` reads here, ever. Every app names its transcriber env
// vars differently (smart-org: `SMART_ORG_TRANSCRIBER_URL`/`_TOKEN`); the
// caller resolves its own names and injects the resolved `{ url, token }`
// through `createTranscriberClient`. Callers that want "read env fresh on
// every call" (so a changed `.env.local` takes effect without a process
// restart — smart-org's own rule) just call the factory again per request
// instead of caching the returned client.
export interface TranscriberSegment {
  startMs: number
  endMs: number
  text: string
}

export interface TranscriberResult {
  text: string
  model: string
  durationMs: number | null
  processingMs: number
  segments: TranscriberSegment[]
}

/** Mirrors the transcriber service's own error codes 1:1 (`model_unavailable`,
 * `busy`, `timeout`, `decode_failed`, `payload_too_large`,
 * `insufficient_memory`) plus `upstream_error` for anything else
 * (unreachable, non-JSON, unexpected status, or unconfigured). */
export class TranscriberError extends Error {
  code: string
  status: number
  constructor(code: string, status: number, message: string) {
    super(message)
    this.name = 'TranscriberError'
    this.code = code
    this.status = status
  }
}

export interface TranscriberClientConfig {
  /** Base URL of the transcriber service, or `null`/`undefined`/`''` when
   * unconfigured — callers decide what "unconfigured" means for their own
   * `GET` config route; this client just refuses to call out in that case. */
  url: string | null | undefined
  token: string | null | undefined
}

export interface TranscribeOptions {
  model?: string
  ext: string
  signal?: AbortSignal
}

export interface TranscriberClient {
  transcribe(audio: Buffer, opts: TranscribeOptions): Promise<TranscriberResult>
}

/** Builds a transcriber client bound to one resolved `{ url, token }` pair.
 * Pure wiring — never touches `process.env` itself. */
export function createTranscriberClient(config: TranscriberClientConfig): TranscriberClient {
  return {
    async transcribe(audio, opts) {
      const base = config.url
      const token = config.token
      if (!base || !token) {
        throw new TranscriberError('upstream_error', 503, 'سرویس رونویسی صوتی تنظیم نشده است.')
      }
      const url = new URL('/transcribe', base.replace(/\/+$/, ''))
      if (opts.model) url.searchParams.set('model', opts.model)
      url.searchParams.set('ext', opts.ext)

      let res: Response
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/octet-stream' },
          // `Buffer` itself isn't in the DOM `BodyInit` union the installed
          // lib.dom.d.ts declares for `fetch` (Node's own undici accepts it
          // at runtime) — wrap in a `Blob` so this also typechecks cleanly.
          body: new Blob([new Uint8Array(audio)]),
          signal: opts.signal,
          cache: 'no-store',
        })
      } catch (error) {
        throw new TranscriberError(
          'upstream_error',
          502,
          error instanceof Error ? error.message : 'سرویس رونویسی صوتی پاسخ نداد.',
        )
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string; message?: string } | null
        throw new TranscriberError(
          body?.error || 'upstream_error',
          res.status,
          body?.message || `سرویس رونویسی صوتی با وضعیت ${res.status} پاسخ داد.`,
        )
      }

      const data = (await res.json().catch(() => null)) as TranscriberResult | null
      if (!data || typeof data.text !== 'string') {
        throw new TranscriberError('upstream_error', 502, 'پاسخ سرویس رونویسی صوتی نامعتبر بود.')
      }
      return data
    },
  }
}
