// lib/voice/config.ts — card ۱۹'s env-derived caps, read once per call (not
// cached at module load) so a changed .env.local takes effect on the next
// `next dev` reload without a process restart, same as the rest of this
// app's env reads.

/** Default 8 MiB — card's own number, and it MUST stay under Next 16's
 * silent `proxyClientMaxBodySize` default (10,485,760): a body between 8
 * MiB and that ceiling would otherwise be truncated by the proxy before
 * this route ever sees it, turning a clean 413 into a corrupt upload. */
export const DEFAULT_MAX_BYTES = 8 * 1024 * 1024

export function voiceMaxBytes(): number {
  const raw = Number(process.env.SMART_ORG_VOICE_MAX_BYTES)
  const value = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_BYTES
  // 🔴 Card: "must stay < 10 MiB" — clamp even a misconfigured env value
  // rather than let an operator accidentally re-introduce the silent-
  // truncation trap above.
  return Math.min(value, 10 * 1024 * 1024 - 1)
}

/** Card ۲۰'s recording cap — measured/set by card ۱۹ (README.md "Measured"
 * section). Not enforced on the bytes themselves (duration isn't knowable
 * from bytes alone without decoding); the composer's own recorder is the
 * real enforcement point. Exposed here so `GET` can tell it what to show. */
export function voiceMaxSeconds(): number {
  const raw = Number(process.env.SMART_ORG_VOICE_MAX_SECONDS)
  return Number.isFinite(raw) && raw > 0 ? raw : 90
}

export function voiceRetentionDays(): number {
  const raw = Number(process.env.SMART_ORG_VOICE_RETENTION_DAYS)
  return Number.isFinite(raw) && raw > 0 ? raw : 7
}

export function voiceBucket(): string {
  return process.env.SMART_ORG_VOICE_BUCKET || 'smart-org-voice'
}

export function transcriberUrl(): string | null {
  return process.env.SMART_ORG_TRANSCRIBER_URL || null
}

export function transcriberToken(): string | null {
  return process.env.SMART_ORG_TRANSCRIBER_TOKEN || null
}

/** `true` only when BOTH env vars needed to reach the transcriber service
 * are set — card's own "no default URL; loopback-only like
 * SESSION_CONSOLE_URL" rule (unlike lib/console/client.ts's
 * `DEFAULT_BASE_URL`, which card ۲۸'s own verify flagged as an untestable
 * "unset" path — this card does not repeat that mistake). */
export function isVoiceConfigured(): boolean {
  return Boolean(transcriberUrl() && transcriberToken())
}
