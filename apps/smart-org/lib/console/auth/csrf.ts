// CSRF کنسول — DESIGN.md §۳ T3: Origin allow-list + nonce یک‌بارمصرف سروری.
// بی CORS (هیچ‌کدام از مسیرهای کنسول هدر Access-Control-Allow-* نمی‌گذارد).
//
// فروشگاهِ nonce در حافظه‌ی پروسه است — کافی برای یک نمونه‌ی Next.js (کنسول
// روی یک LXC، یک پروسه). اگر روزی چند replica شد، باید به Redis/DB منتقل شود.
import type { NextRequest } from 'next/server'
import { randomBytes } from 'crypto'

const NONCE_TTL_MS = 5 * 60 * 1000
export const CONSOLE_NONCE_HEADER = 'x-console-nonce'

interface NonceEntry {
  userId: string
  expiresAt: number
}

const nonceStore = new Map<string, NonceEntry>()

function sweep() {
  const now = Date.now()
  for (const [key, value] of nonceStore) {
    if (value.expiresAt < now) nonceStore.delete(key)
  }
}

export function issueConsoleNonce(userId: string): string {
  sweep()
  const nonce = randomBytes(24).toString('base64url')
  nonceStore.set(nonce, { userId, expiresAt: Date.now() + NONCE_TTL_MS })
  return nonce
}

/** یک‌بارمصرف: حتی وقتی نامعتبر/مال کاربر دیگر است هم از فروشگاه حذف می‌شود */
export function consumeConsoleNonce(nonce: string | null, userId: string): boolean {
  if (!nonce) return false
  const entry = nonceStore.get(nonce)
  nonceStore.delete(nonce)
  if (!entry) return false
  if (entry.expiresAt < Date.now()) return false
  if (entry.userId !== userId) return false
  return true
}

function parseAllowedOrigins(): string[] {
  return (process.env.SESSION_CONSOLE_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Origin روی allow-list — بدون CORS، فقط بررسی هدر Origin درخواست */
export function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  return parseAllowedOrigins().includes(origin)
}
