// کلید شناسایی عضو طرح شرکت پشتیبان — توابع خالص، بدون وابستگی به دیتابیس.
//
// چرا از `member-lookup.ts` جدا شد: کارت مشتری در `/pos` یک کامپوننت کلاینتی است و همین
// چند تابع را لازم دارد. اگر از همان ماژولی می‌گرفت که کوئری Prisma دارد، منطق سمت سرور
// وارد باندل مرورگر می‌شد. مرز: این فایل «شکل کلید» را می‌داند، آن فایل «چه کسی عضو است».
import type { SponsorMemberGroup } from '@prisma/bazaar-client'

/** کلیدی که اپراتور می‌زند: کد ملی ۱۰رقمی یا شمارهٔ پرسنلی ۶رقمی. */
export type MemberKeyKind = 'NATIONAL_ID' | 'PERSONNEL_NO'

export interface MemberKey {
  kind: MemberKeyKind
  value: string
}

export const NATIONAL_ID_LENGTH = 10
export const PERSONNEL_NO_LENGTH = 6

/** ارقام فارسی (۰-۹) و عربی (٠-٩) → لاتین. */
export function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)
    if (fa >= 0) return String(fa)
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  })
}

/**
 * تشخیص نوع کلید از روی طول. در دادهٔ واقعی شرکت گاز هیچ شمارهٔ پرسنلی ۶رقمی با هیچ
 * کد ملی ۱۰رقمی برخورد نداشت (بررسی شد)، پس یک فیلد ورودی واحد ابهام ایجاد نمی‌کند.
 *
 * ارقام فارسی/عربی هم نرمال می‌شوند: بارکدخوان کارت ملی (فاز ۸) و کیبورد فارسی هر دو
 * می‌توانند ارقام غیرلاتین بدهند و بدون نرمال‌سازی، تطبیق بی‌صدا شکست می‌خورد.
 */
export function parseMemberKey(raw: string): MemberKey | null {
  const digits = normalizeDigits(raw).trim()
  if (!/^\d+$/.test(digits)) return null
  if (digits.length === NATIONAL_ID_LENGTH) return { kind: 'NATIONAL_ID', value: digits }
  if (digits.length === PERSONNEL_NO_LENGTH) return { kind: 'PERSONNEL_NO', value: digits }
  return null
}

/** آیا ورودی به طول یکی از کلیدهای مجاز رسیده؟ — شرط «حالا استعلام بزن» در `/pos`. */
export function isLookupKeyLength(raw: string): boolean {
  return parseMemberKey(raw) !== null
}

/** برچسب فارسی گروه — در کارت تأیید صفحهٔ فروش نشان داده می‌شود. */
export const MEMBER_GROUP_LABEL: Record<SponsorMemberGroup, string> = {
  OFFICIAL: 'کارکنان رسمی',
  DIRECT_CONTRACT: 'قرارداد مستقیم کارگری',
  CONTRACTOR: 'شاغلین پیمانکاری',
}
