// سقف ≤۱ درخواست در ثانیه برای GET /api/auth/messenger/status — کارت ۸الف.
// الگو: apps/smart-org/lib/console/auth/rate-limit.ts (فروشگاه در حافظه‌ی
// پروسه، همان محدودیت تک‌پروسه‌ای؛ این endpoint هم polling است نه چیز حساس
// به توزیع‌شدگی چندپروسه‌ای).
const STATUS_MIN_INTERVAL_MS = 1000

const lastStatusCallAt = new Map<string, number>()

/** true یعنی هنوز زیر سقف است. فقط درخواست‌هایی که واقعاً رد نشدند زمان را به‌روز می‌کنند. */
export function checkMessengerStatusRateLimit(key: string): boolean {
  const now = Date.now()
  const last = lastStatusCallAt.get(key)
  if (last !== undefined && now - last < STATUS_MIN_INTERVAL_MS) return false
  lastStatusCallAt.set(key, now)
  return true
}
