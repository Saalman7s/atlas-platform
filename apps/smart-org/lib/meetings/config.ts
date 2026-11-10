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
