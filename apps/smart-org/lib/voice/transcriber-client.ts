// lib/voice/transcriber-client.ts — thin wrapper over `@atlas/voice/server`.
// Card SMO-M49 card 3: the HTTP client itself moved into the core package;
// this file's only job is reading this app's own env var names
// (`SMART_ORG_TRANSCRIBER_URL`/`_TOKEN`) fresh on every call — same as
// before, so a changed `.env.local` takes effect on the next `next dev`
// reload without a process restart — and handing them to the package's
// factory. The package itself never reads `process.env`.
import { createTranscriberClient } from '@atlas/voice/server'
import { transcriberToken, transcriberUrl } from './config'

export type { TranscriberResult, TranscriberSegment, TranscribeOptions } from '@atlas/voice/server'
export { TranscriberError } from '@atlas/voice/server'

export async function transcribe(
  audio: Buffer,
  opts: { model?: string; ext: string; signal?: AbortSignal },
) {
  const client = createTranscriberClient({ url: transcriberUrl(), token: transcriberToken() })
  return client.transcribe(audio, opts)
}
