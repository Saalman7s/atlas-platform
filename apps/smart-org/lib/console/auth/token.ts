// توکن unlock کنسول — DESIGN.md §۱ تصمیم ۵، کارت ۲۹.
// HMAC-SHA256(SESSION_CONSOLE_TOKEN, userId|verbClass|exp)، TTL ۱۵ دقیقه.
// 🔴 سرویس session-console (کارت ۲۷/۳۰) همین قرارداد را مستقل پیاده می‌کند
// و همان SESSION_CONSOLE_TOKEN را می‌خواند — فرمت این فایل تغییر نکند بی
// هماهنگی با آن کارت (دو پیاده‌سازی مستقل از یک قرارداد، نه یک کتابخانه‌ی
// مشترک، چون session-console سرویس Node جدا است نه بخشی از این اپ Next).
import { createHmac, timingSafeEqual } from 'crypto'

export const UNLOCK_COOKIE = 'console_unlock'
export const UNLOCK_TTL_MS = 15 * 60 * 1000

export type ConsoleVerbClass = 'read' | 'write' | 'destructive' | 'spawn'
export const CONSOLE_VERB_CLASSES: ConsoleVerbClass[] = ['read', 'write', 'destructive', 'spawn']

function secret(): string {
  const value = process.env.SESSION_CONSOLE_TOKEN
  if (!value) throw new Error('SESSION_CONSOLE_TOKEN تنظیم نشده است')
  return value
}

export function issueUnlockToken(userId: string, verbClass: ConsoleVerbClass): string {
  const exp = Date.now() + UNLOCK_TTL_MS
  const payload = `${userId}|${verbClass}|${exp}`
  const sig = createHmac('sha256', secret()).update(payload).digest('base64url')
  return `${Buffer.from(payload, 'utf-8').toString('base64url')}.${sig}`
}

export interface VerifiedUnlockToken {
  userId: string
  verbClass: ConsoleVerbClass
  exp: number
}

/**
 * توکنی که پنل با secret ی خودش صادر کرده را با `instanceSecret` دوباره امضا
 * می‌کند تا کنسول instance ی هدف بتواند آن را verify کند.
 *
 * چرا لازم است: هر کنسول فقط توکن‌هایی را می‌پذیرد که با `SESSION_CONSOLE_TOKEN`
 * ی خودش امضا شده‌اند. پنل، توکن را ابتدا با secret ی خودش verify می‌کند
 * (`verifyUnlockToken` در route)؛ سپس پیش از ارسال به instance ی هدف این
 * تابع آن را با `instanceSecret` (= `instance.token` که همان `SESSION_CONSOLE_TOKEN`
 * آن instance است) دوباره امضا می‌کند. برای instance ی saeed (که secret یکی است)
 * خروجی با ورودی bit-for-bit یکسان است.
 *
 * payload (userId|verbClass|exp) بدون تغییر می‌ماند — TTL تمدید نمی‌شود.
 * هر مشکل در decode ⇒ `null` (caller باید پیش از این تابع verify کرده باشد).
 */
export function resignUnlockTokenFor(token: string, instanceSecret: string): string | null {
  if (!token || !instanceSecret) return null
  const dot = token.indexOf('.')
  if (dot === -1) return null
  const payloadB64 = token.slice(0, dot)
  if (!payloadB64) return null

  let payloadRaw: Buffer
  try {
    payloadRaw = Buffer.from(payloadB64, 'base64url')
  } catch {
    return null
  }

  const newSig = createHmac('sha256', instanceSecret).update(payloadRaw).digest('base64url')
  return `${payloadB64}.${newSig}`
}

/** توکن یک کلاس را باز می‌کند، نه همه را — requiredClass باید دقیقاً برابر باشد */
export function verifyUnlockToken(
  token: string | undefined | null,
  expectedUserId: string,
  requiredClass: ConsoleVerbClass
): VerifiedUnlockToken | null {
  if (!token) return null
  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return null

  let payloadRaw: Buffer
  try {
    payloadRaw = Buffer.from(payloadB64, 'base64url')
  } catch {
    return null
  }

  const expectedSig = createHmac('sha256', secret()).update(payloadRaw).digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) return null

  const [userId, verbClassRaw, expStr] = payloadRaw.toString('utf-8').split('|')
  const exp = Number(expStr)
  if (!userId || !verbClassRaw || !Number.isFinite(exp)) return null
  if (exp < Date.now()) return null
  if (userId !== expectedUserId) return null
  if (verbClassRaw !== requiredClass) return null
  if (!CONSOLE_VERB_CLASSES.includes(verbClassRaw as ConsoleVerbClass)) return null

  return { userId, verbClass: verbClassRaw as ConsoleVerbClass, exp }
}
