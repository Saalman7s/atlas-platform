// سطل توکن تلاش‌های unlock — ۵ تلاش در ۱۰ دقیقه به ازای کاربر (کارت ۲۹، تست ۳).
// فروشگاه در حافظه‌ی پروسه، مثل csrf.ts — همان محدودیت تک‌پروسه‌ای.
const WINDOW_MS = 10 * 60 * 1000
export const MAX_UNLOCK_ATTEMPTS = 5

const attempts = new Map<string, number[]>()

function recentAttempts(userId: string): number[] {
  const now = Date.now()
  const list = (attempts.get(userId) ?? []).filter((t) => now - t < WINDOW_MS)
  attempts.set(userId, list)
  return list
}

/** true یعنی هنوز زیر سقف است و اجازه‌ی تلاش تازه دارد */
export function checkUnlockRateLimit(userId: string): boolean {
  return recentAttempts(userId).length < MAX_UNLOCK_ATTEMPTS
}

/** فقط روی تلاش ناموفق صدا زده شود — تلاش موفق سقف را مصرف نمی‌کند */
export function recordUnlockAttempt(userId: string): void {
  const list = recentAttempts(userId)
  list.push(Date.now())
  attempts.set(userId, list)
}
