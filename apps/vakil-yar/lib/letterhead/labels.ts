// برچسب‌های ثابت ماژول سربرگ (S1-J) — محلی به همین ماژول.
//
// نکته‌ی مهم (الگوی باگ واقعی S1-N/S1-E): این فایل هم از سرویس سرور (letterhead-service.ts)
// و هم از کامپوننت 'use client' (letterhead-document.tsx) وارد می‌شود. `@/lib/db` هم
// تایپ/enum Prisma را export می‌کند و هم PrismaPg (بسته‌ی `pg`، وابسته به ماژول‌های Node مثل
// `dns`) را نمونه‌سازی می‌کند — import مقداریِ هر export از آن کل ماژول را با خودش به باندل
// کلاینت می‌کشد. RoleKey در Prisma فقط یک شیء رشته‌ای ثابت است، پس اینجا با `import type`
// (پاک‌شونده در کامپایل) گرفته شده؛ هیچ مقدار runtime از @/lib/db وارد نمی‌شود.
import type { RoleKey } from '@/lib/db'

/** عنوان حرفه‌ای/رسمی هر نقش برای چاپ در هدر سربرگ — عمداً رسمی‌تر از برچسب‌های سایدبار. */
export const letterheadRoleLabels: Record<RoleKey, string> = {
  TRAINEE: 'وکیل کارآموز دادگستری',
  INDEPENDENT: 'وکیل پایه یک دادگستری',
  SUPERVISOR: 'وکیل سرپرست دادگستری',
  STAFF: '',
}
