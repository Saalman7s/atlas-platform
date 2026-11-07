// کارت ۵۲ / م‌۱ — تصمیمِ «کدام پوسته» در یک تابع خالص، کنارِ
// `dashboard-layout.tsx` (که آن را دوباره export می‌کند، تا هم grep‌شدنی باشد
// و هم تستِ واحد بگیرد بی آن‌که tsx مجبور شود کل درختِ React و `@atlas/ui` را
// بار کند).
//
// چرا route group نساختیم: `app/dashboard/layout.tsx` روی همه‌ی زیرمسیرها
// می‌نشیند و هر route group هم همان را ارث می‌برد — پس گروه‌بندی مسیر
// پوسته را عوض نمی‌کند، فقط یک لایه‌ی نامرئی اضافه می‌کند.

/** ریشه‌ی کارگاهِ تمام‌صفحه. تنها مسیری که پوسته‌ی دمو۱ را نمی‌گیرد. */
export const WORKSHOP_ROOT = '/dashboard/chat'

/**
 * آیا این مسیر کارگاهِ تمام‌صفحه است؟
 *
 * `/dashboard/chat` و هر زیرمسیرش ⇒ `true`.
 * `/dashboard/chatters` ⇒ `false` — مرزِ قطعه (`/`) سنجیده می‌شود نه پیشوندِ
 * رشته‌ای، وگرنه هر مسیری که با «chat» شروع شود سایدبارش را از دست می‌دهد.
 */
export function isWorkshopRoute(pathname: string): boolean {
  if (typeof pathname !== 'string' || pathname.length === 0) return false
  // `/dashboard/chat/` را با `/dashboard/chat` یکی می‌گیریم؛ `usePathname`
  // معمولاً اسلشِ پایانی نمی‌دهد ولی `trailingSlash: true` ی آینده می‌دهد.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return path === WORKSHOP_ROOT || path.startsWith(`${WORKSHOP_ROOT}/`)
}
