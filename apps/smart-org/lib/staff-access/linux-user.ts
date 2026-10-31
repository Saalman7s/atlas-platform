/**
 * کارت ۶۰ — شکل نام کاربر لینوکس (قاعده‌ی `useradd`): با حرف کوچک یا `_`
 * شروع شود، سپس حداکثر ۳۱ نویسه از حروف کوچک/رقم/`_`/`-` (جمعاً ≤۳۲).
 */
const LINUX_USER_PATTERN = /^[a-z_][a-z0-9_-]{0,31}$/

/** برگشتیِ `normalizeLinuxUser` برای ورودی رد‌شده — تمایزش از `null` (یعنی
 * «عمداً خالی شد») لازم است چون هر دو یک مقدار falsy نیستند. */
export const INVALID_LINUX_USER = Symbol('invalid-linux-user')

/**
 * کارت ۶۰ — نرمال‌سازی + اعتبارسنجی سمت سرور برای `User.linuxUser`. این
 * مقدار یک هویت امنیتی است (تعیین می‌کند چت/کنسول این شخص با کدام uid
 * اجرا شود)، پس فقط چک UI کافی نیست. رشته‌ی خالی/فقط‌فاصله یا `null`/
 * `undefined` ⇒ `null` (یعنی «این شخص دستگاهی ندارد»)؛ هر چیز دیگر که با
 * الگوی بالا جور نشود ⇒ `INVALID_LINUX_USER`. تابع خالص و بی وابستگی به DB
 * یا next/server — `app/api/staff-access/route.ts` از آن استفاده می‌کند.
 * Next در `next build` هر export ی غیر از متدهای HTTP و فیلدهای پیکربندی
 * را رد می‌کند، پس این تعریف‌ها نمی‌توانند از روت خود صادر شوند.
 */
export function normalizeLinuxUser(raw: unknown): string | null | typeof INVALID_LINUX_USER {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'string') return INVALID_LINUX_USER
  const trimmed = raw.trim()
  if (trimmed === '') return null
  return LINUX_USER_PATTERN.test(trimmed) ? trimmed : INVALID_LINUX_USER
}

export { LINUX_USER_PATTERN }
