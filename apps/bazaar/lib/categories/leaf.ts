// فاز ۲۷ کارت ۰۶ — پیش‌بین خالصِ «برگ بودن» (Q1=الف: کالا فقط روی گروه برگ).
//
// چرا جدا از `leaf.server.ts`: صفحهٔ درخت دسته‌بندی (کارت ۱۱) معمولاً فهرست کامل
// دسته‌های سازمان را از قبل در حافظه دارد (با `path` هرکدام، از همان API که الان هم
// برای ساخت درخت کلاینتی `app/(protected)/categories/lib/tree.ts` می‌خواند) — تعیین
// «این گره برگ است یا نه» روی آن فهرست نباید یک کوئری تازه بسازد. این تابع همان تعیین
// را بدون `db` انجام می‌دهد؛ `leaf.server.ts` نسخهٔ معتبر-همیشه (کوئری مستقیم) را
// برای مرز نوشتن API می‌سازد.
import { isDescendantOf } from './path'

/**
 * آیا گرهٔ با مسیر `ownPath` برگ است؟ یعنی هیچ عضوی از `allPaths` نسل راستین آن نیست.
 * `allPaths` باید شامل `ownPath` خودش هم باشد (مثل فهرست کامل دسته‌های یک سازمان)؛
 * `isDescendantOf` خودش تساوی را رد می‌کند، پس حضور `ownPath` در فهرست بی‌اثر است.
 */
export function isLeafCategory(ownPath: string, allPaths: Iterable<string>): boolean {
  for (const path of allPaths) {
    if (isDescendantOf(path, ownPath)) return false
  }
  return true
}
