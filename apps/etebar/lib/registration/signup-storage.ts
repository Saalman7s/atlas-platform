'use client'

/**
 * وضعیت ثبت‌نام پرسنل بین step-1 تا step-3.
 * فقط sessionStorage کافی نبود: روی موبایل وقتی کاربر برای خواندن پیامک OTP به برنامه‌ی پیام‌ها
 * می‌رود، مرورگر یا webview ی داخل پیام‌رسان زبانه را از نو می‌سازد و sessionStorage پاک می‌شود ⇒
 * step-2/3 به step-1 بی موبایل ⇒ /login — «حلقه‌ی ورود» (ETB-M19). حالا در هر دو نوشته می‌شود و
 * نسخه‌ی localStorage پس از SIGNUP_TTL_MS منقضی است؛ پس از ثبت‌نام هر دو پاک می‌شوند.
 */
const STORAGE_KEY = 'etebar-personnel-signup'
export const SIGNUP_TTL_MS = 30 * 60 * 1000

type Stored<T> = T & { savedAt?: number }

function stores(): Storage[] {
  const out: Storage[] = []
  try { out.push(window.sessionStorage) } catch { /* storage بسته */ }
  try { out.push(window.localStorage) } catch { /* storage بسته */ }
  return out
}

export function saveSignupState<T extends object>(value: T): void {
  const raw = JSON.stringify({ ...value, savedAt: Date.now() })
  for (const s of stores()) {
    try { s.setItem(STORAGE_KEY, raw) } catch { /* quota/private mode */ }
  }
}

export function loadSignupState<T extends object>(now: number = Date.now()): T | null {
  for (const s of stores()) {
    let raw: string | null = null
    try { raw = s.getItem(STORAGE_KEY) } catch { continue }
    if (!raw) continue
    try {
      const parsed = JSON.parse(raw) as Stored<T>
      if (typeof parsed.savedAt === 'number' && now - parsed.savedAt > SIGNUP_TTL_MS) continue
      return parsed
    } catch { continue }
  }
  return null
}

export function clearSignupState(): void {
  for (const s of stores()) {
    try { s.removeItem(STORAGE_KEY) } catch { /* ignore */ }
  }
}
