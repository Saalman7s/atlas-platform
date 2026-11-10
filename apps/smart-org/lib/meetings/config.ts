// lib/meetings/config.ts — SMO-M49 card ۴'s own tiny env reader.
//
// Deliberately NOT importing `lib/voice/config.ts`: card ۳ is moving that
// file into `@atlas/voice` *right now*, in parallel with this card, so
// anything imported from it is a moving target this card does not own.
// Reuses the SAME env var NAMES that app already defines
// (`SMART_ORG_TRANSCRIBER_URL`/`_TOKEN`) — same loopback service, same
// shared secret — but reads `process.env` directly here, fresh on every
// call, exactly like every other config reader in this app (a changed
// `.env.local` takes effect on the next `next dev` reload without a
// process restart).
export function transcriberUrl(): string | null {
  return process.env.SMART_ORG_TRANSCRIBER_URL || null
}

export function transcriberToken(): string | null {
  return process.env.SMART_ORG_TRANSCRIBER_TOKEN || null
}

export function isLiveTranscriptionConfigured(): boolean {
  return Boolean(transcriberUrl() && transcriberToken())
}

/** §۲.۲'s nominal chunk is ~320KB (10s, PCM16 mono 16kHz = 32KB/s). Default
 * cap is generous (2 MiB ⇒ ~60s-worth) but — same trap `lib/voice/
 * config.ts`'s `DEFAULT_MAX_BYTES` doc comment flags — MUST stay under Next
 * 16's silent `proxyClientMaxBodySize` default (10,485,760 bytes): anything
 * at or above that ceiling is truncated by the proxy before this route ever
 * sees it, turning a clean 413 into a corrupt chunk. */
const DEFAULT_LIVE_CHUNK_MAX_BYTES = 2 * 1024 * 1024

export function liveChunkMaxBytes(): number {
  const raw = Number(process.env.SMART_ORG_MEETINGS_LIVE_CHUNK_MAX_BYTES)
  const value = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_LIVE_CHUNK_MAX_BYTES
  return Math.min(value, 10 * 1024 * 1024 - 1)
}
