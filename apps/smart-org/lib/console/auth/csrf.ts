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

function originOf(url: string | null): string | null {
  if (!url) return null
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * Origin روی allow-list — بدون CORS، فقط بررسی هدرهای درخواست (یافته‌ی verify ی
 * ۲۸، کارت ۳۹): مرورگرهای واقعی روی GET هم‌مبدأ هدر `Origin` نمی‌فرستند، فقط
 * POST/PUT/… همیشه `Origin` دارند. پس این تابع باید بدون `Origin` هم بتواند
 * هم‌مبدأ-بودن را با سیگنال‌های دیگر مرورگر تشخیص دهد، بدون اینکه امنیت
 * cross-site/same-site پایین بیاید.
 *
 * ترتیب قطعی (هیچ شاخه‌ای به شاخه‌ی ضعیف‌تر fallback نمی‌کند):
 *  ۱) `Origin` هست ⇒ فقط allow-list؛ حکم نهایی همین‌جاست.
 *  ۲) `Sec-Fetch-Site` روی `cross-site`/`same-site` است ⇒ رد قطعی، حتی اگر
 *     `Referer` بعداً هم‌مبدأ به نظر برسد (Fetch Metadata قابل جعل از سمت
 *     مرورگر نیست؛ `Referer` می‌تواند توسط extension/پروکسی تغییر کند).
 *  ۳) `Sec-Fetch-Site: same-origin` ⇒ پذیرش (مرورگرهای امروزی — Chrome,
 *     Firefox, Safari ۱۶.۴+ — این را خودشان، بی امکان جعل از صفحه، می‌فرستند).
 *  ۴) نه `Origin` نه `Sec-Fetch-Site` معتبر (مرورگر قدیمی‌تر که Fetch Metadata
 *     ندارد؛ `Sec-Fetch-Site` غایب یا `none`) ⇒ آخرین fallback: `Referer` با
 *     تطبیق مبدأ کامل (`new URL(referer).origin`)، نه prefix. غیاب `Referer`
 *     (یا هر مقدار نامعتبر) ⇒ رد.
 */
export function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  if (origin) return parseAllowedOrigins().includes(origin)

  const secFetchSite = req.headers.get('sec-fetch-site')
  if (secFetchSite === 'cross-site' || secFetchSite === 'same-site') return false
  if (secFetchSite === 'same-origin') return true

  const refererOrigin = originOf(req.headers.get('referer'))
  if (!refererOrigin) return false
  return parseAllowedOrigins().includes(refererOrigin)
}
