// برچسب‌های ثابت صفحه‌ی حساب مالی (S1-N) — محلی به همین ماژول، چیزی از جای دیگر کپی نشده.
//
// نکته‌ی مهم (باگ واقعی کشف و رفع‌شده در همین نشست): این فایل از finance-panel.tsx
// ('use client') وارد می‌شود. `@/lib/db` هم تایپ/enum Prisma را export می‌کند و هم در همان
// فایل PrismaPg (بسته‌ی `pg`، وابسته به ماژول‌های Node مثل `dns`) را نمونه‌سازی می‌کند —
// import مقداریِ هر export از آن (حتی فقط یک enum) کل ماژول را با خودش به باندل کلاینت
// می‌کشد و صفحه با خطای Module not found: Can't resolve 'dns' در مرورگر می‌شکند (الگوی
// دقیقاً مشابه باگ مستندشده‌ی S1-E با bucket/@atlas/s3). RoleKey در Prisma فقط یک شیء رشته‌ای
// ثابت است (RoleKey.TRAINEE === 'TRAINEE')، پس این‌جا با import type (پاک‌شونده در کامپایل) +
// literal رشته‌ای جایگزین شد؛ هیچ مقدار runtime از @/lib/db وارد نمی‌شود.
import type { RoleKey } from '@/lib/db'

/** دسته‌بندی تراکنش — فهرست ثابت به‌جای متن آزاد، تا فیلتر/گزارش دوره‌ای معنادار بماند. */
export const TRANSACTION_CATEGORIES = [
  'حق‌الوکاله',
  'هزینه دادرسی',
  'اجاره دفتر',
  'حقوق و دستمزد',
  'تجهیزات و لوازم',
  'رفت‌وآمد',
  'سایر',
] as const

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number]

/** نام ماه‌های شمسی — آرایه‌ی محلی ساده (نه «هلپر شبکه‌ی ماه»)، برای برچسب نمودار روند. */
export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
] as const

/** برچسب نقش — فقط برای نمایش در انتخاب‌گر «حساب کدام عضو» در پنل سرپرست. */
export const roleKeyLabels: Record<RoleKey, string> = {
  TRAINEE: 'کارآموز',
  INDEPENDENT: 'وکیل مستقل',
  SUPERVISOR: 'سرپرست',
  STAFF: 'کارمند',
}
