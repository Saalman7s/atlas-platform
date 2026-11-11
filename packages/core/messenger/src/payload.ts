// Deep-link start payloads: shared across every platform (the limit comes
// from Bale/Telegram-style deep links, not from any one bot implementation).

import { randomBytes } from 'node:crypto'

const PAYLOAD_PATTERN = /^[A-Za-z0-9_-]{8,64}$/

/** Whether `payload` is a legal `/start <payload>` deep-link payload. */
export function isValidPayload(payload: string): boolean {
  return PAYLOAD_PATTERN.test(payload)
}

/**
 * A fresh random deep-link payload, safe to embed in a `https://ble.ir/<bot>?start=<payload>`
 * URL as-is (base64url: only `[A-Za-z0-9_-]`, no padding).
 *
 * 24 random bytes -> 32 base64url characters, inside the `[8, 64]` length
 * `isValidPayload` requires.
 */
export function newLinkPayload(): string {
  return randomBytes(24).toString('base64url')
}
