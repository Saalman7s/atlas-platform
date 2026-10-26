// lib/voice/transcriber-client.ts — the ONLY place in this app that talks
// to `services/transcriber` (card ۱۹'s 🔴 rule, same shape as
// lib/console/client.ts for session-console). The panel never spawns
// Python and never sees `TRANSCRIBER_PYTHON`/`TRANSCRIBER_TOOL_DIR` —
// every fact about a transcription arrives through this HTTP client.
import { transcriberToken, transcriberUrl } from './config'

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

/** Mirrors the service's own error codes 1:1 (`model_unavailable`, `busy`,
 * `timeout`, `decode_failed`, `payload_too_large`) plus `upstream_error`
 * for anything else (unreachable, non-JSON, unexpected status). */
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

export async function transcribe(
  audio: Buffer,
  opts: { model?: string; ext: string; signal?: AbortSignal },
): Promise<TranscriberResult> {
  const base = transcriberUrl()
  const token = transcriberToken()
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
      // lib.dom.d.ts declares for `fetch` (Node's own undici accepts it at
      // runtime) — wrap in a `Blob` so this also typechecks cleanly.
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
}
