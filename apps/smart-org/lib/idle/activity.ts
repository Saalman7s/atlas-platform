// منطق خالص «بی‌کاری ۳۰ دقیقه‌ای» (کارت ۷ب) — تصمیم سعید: ping ی مرور
// پس‌زمینه (سوال هر ۳ ثانیه، فهرست سشن‌ها، SSE، رونویسی) هرگز نباید سشن را
// تمدید کند، فقط فعالیت واقعی (صفحه‌کلید/کلیک/لمس/اسکرول/برگشتِ تب) —
// throttled به حداکثر یک‌بار در دقیقه. این فایل بی DOM/بی next-auth است تا
// بی مرورگر/سرور تست شود (lib/idle/__checks__/activity.check.ts).
//
// چرا این مسیر (heartbeat از رویداد تعامل) نه مسیر دیگر (هدر x-background:1
// روی هر fetch پس‌زمینه)؟ بخش زیادی از «فعالیت واقعی» در این اپ هیچ
// درخواستی به سرور نمی‌زند (تایپ در جعبهٔ پیام، اسکرول رونوشت) — هدرگذاری
// فقط درخواست‌های شبکه را می‌بیند، نه این‌ها را. و برعکس، ممیزی همه‌ی
// fetchهای پس‌زمینهٔ موجود/آینده برای تگ‌گذاری با x-background دستی و
// شکننده است — یک جا فراموش‌شدن یعنی idle timeout عملاً خاموش می‌شود. گوش‌دادن
// به تعامل DOM یک‌بار، در یک provider، هیچ‌کدام از این دو ریسک را ندارد.

export const IDLE_QUALIFYING_DOM_EVENTS = [
  'keydown',
  'mousedown',
  'click',
  'touchstart',
  'scroll',
  'wheel',
] as const

export type IdleQualifyingDomEvent = (typeof IDLE_QUALIFYING_DOM_EVENTS)[number]

/** آیا نوع این رویداد DOM «فعالیت واقعی» حساب می‌شود؟ polling/SSE/تایمر هرگز این رویدادها را نمی‌زنند. */
export function isQualifyingInteraction(eventType: string): boolean {
  return (IDLE_QUALIFYING_DOM_EVENTS as readonly string[]).includes(eventType)
}

/** برگشت به تب (visible)، نه ترک آن — فقط برگشت «فعالیت واقعی» است. */
export function isVisibleVisibilityChange(visibilityState: string): boolean {
  return visibilityState === 'visible'
}

export const DEFAULT_HEARTBEAT_THROTTLE_MS = 60_000

/**
 * آیا الان باید سشن را تمدید کرد (heartbeat واقعی بزنیم)؟ throttle مستقل از
 * نوع رویداد — چند رویداد واجد شرط در یک دقیقه فقط یک تمدید می‌شوند.
 */
export function shouldHeartbeat(
  lastSentAt: number | null,
  now: number,
  throttleMs: number = DEFAULT_HEARTBEAT_THROTTLE_MS,
): boolean {
  if (lastSentAt === null) return true
  return now - lastSentAt >= throttleMs
}

/** سشن (بر پایهٔ session.expires ی next-auth) الان منقضی است؟ */
export function isSessionExpired(expiresAtIso: string | null | undefined, now: number): boolean {
  if (!expiresAtIso) return false
  const expiresAt = new Date(expiresAtIso).getTime()
  if (Number.isNaN(expiresAt)) return false
  return now >= expiresAt
}
