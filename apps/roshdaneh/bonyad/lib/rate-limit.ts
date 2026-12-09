/**
 * محدودیت سادهٔ درون‌فرایندی (per-process) برای جلوگیری از سوءاستفاده روی مسیرهای ثبت‌نام/OTP.
 * برای رویداد تست (یک نمونهٔ سرور) کافی است؛ برای چند نمونهٔ تولید، باید به DB/Redis منتقل شود.
 */
type Bucket = { count: number; resetAt: number }

const store = new Map<string, Bucket>()

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
}

export function checkRateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  const bucket = store.get(key)
  if (!bucket || now >= bucket.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSeconds: 0 }
  }
  if (bucket.count < max) {
    bucket.count += 1
    return { allowed: true, retryAfterSeconds: 0 }
  }
  return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) return real
  return 'unknown'
}

/** پیام فارسی با زمان انتظار. */
export function rateLimitMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60)
  return `تعداد درخواست‌ها بیش از حد مجاز است. ${minutes} دقیقهٔ دیگر دوباره تلاش کنید.`
}
