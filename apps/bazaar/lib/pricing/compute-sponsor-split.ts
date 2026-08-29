/**
 * تقسیم پرداخت فاکتور بین شرکت پشتیبان، مشتری، و تخفیف فروشگاه.
 * قاعدهٔ نهایی: docs/bazaar/features/sales-pricing-and-sponsor.md پیوست ۱ (بازنویسی ۱۴۰۵/۰۶/۰۷).
 * ⚠️ این پیوست جایگزین قاعدهٔ قدیمی «تخفیف ۲۰٪ روی کل فاکتور، وابسته به طرح» شد.
 *
 *   تخفیف فروشگاهی روی دستهٔ کالاست (Category.discountPercent)، نه امتیاز طرح — مشتری
 *   آزاد هم می‌گیرد. طرح شرکت پشتیبان فقط سهم شرکت (companyPercent) را روی «پایهٔ مشمول»
 *   (مجموع مبلغ اقلام دسته‌های دارای تخفیف، پیش از تخفیف) تا سقف باقی‌مانده حساب می‌کند.
 *
 *   گام ۱ — تخفیف هر قلم از دستهٔ خودش (بیرون از این فایل حساب می‌شود، در Invoice.discountAmount جمع می‌شود)
 *   گام ۲ — پایهٔ مشمول طرح = Σ مبلغ اقلام دسته‌های دارای تخفیف (پیش از تخفیف)
 *   گام ۳ — مشمول = min(باقیماندهٔ سقف، پایهٔ مشمول)؛ سهم شرکت = companyPercent% × مشمول
 *   گام ۴ — سهم مشتری = مبلغ کل فاکتور − تخفیف کل − سهم شرکت
 *
 * ⚠️ سهم مشتری عمداً از تفریق به‌دست می‌آید، نه ضرب مستقیم، تا جمع سه سهم همیشه دقیقاً
 * برابر مبلغ فاکتور بماند (همان درسِ فاز ۳: گرد‌کردن مستقل روی هرکدام فاکتور را ناتراز می‌کند).
 *
 * همهٔ مبالغ تومان و صحیح‌اند.
 */

export interface SponsorTerms {
  /** درصد سهم شرکت در بخش مشمول */
  companyPercent: number
  /** سقف مبلغ مشمول به‌ازای هر شخص، در کل رویداد */
  ceilingPerPerson: number
}

export const DEFAULT_TERMS: SponsorTerms = {
  companyPercent: 40,
  ceilingPerPerson: 5_000_000,
}

/** مبالغ فاکتور، از بیرون (سطح فاکتور/اقلام) محاسبه و به این ماژول پاس داده می‌شوند. */
export interface InvoiceTotals {
  /** مبلغ کل فاکتور — پس از تخفیف دستی اپراتور اگر بود، پیش از تخفیف دستهٔ کالا */
  total: number
  /** Σ تخفیف اقلام، هرکدام از درصد دستهٔ خودش (computeCategoryDiscount) */
  discountAmount: number
  /** Σ مبلغ اقلامی که دسته‌شان تخفیف دارد (پیش از تخفیف) — پایهٔ گام ۲ */
  planEligibleBase: number
}

export interface SponsorSplit {
  /** بخشی از پایهٔ مشمول طرح که زیر سقف قرار گرفت و شرکت در آن شریک است */
  eligibleAmount: number
  /** بخشی از پایهٔ مشمول طرح که از سقف بیرون ماند — مشتری خودش می‌پردازد */
  excessAmount: number
  /** تخفیف فروشگاه (ورودی، بدون تغییر برگردانده می‌شود تا فراخوان یک شیء کامل داشته باشد) */
  discountAmount: number
  /** سهم شرکت پشتیبان */
  sponsorAmount: number
  /** سهم پرداختی مشتری */
  customerAmount: number
  /** باقیماندهٔ سقف این شخص پس از این فاکتور */
  remainingCeiling: number
}

/**
 * درصد تخفیف مؤثر یک محصول: اول تخفیف خودِ محصول (اگر تنظیم شده)، وگرنه تخفیف دستهٔ آن —
 * برای استثناهای موردی (تخلیهٔ انبار، پروموشن یک برند) بدون نیاز به تغییر دستهٔ محصول.
 */
export function resolveItemDiscountPercent(
  productDiscountPercent: number | null,
  categoryDiscountPercent: number,
): number {
  return productDiscountPercent ?? categoryDiscountPercent
}

/** تخفیف یک قلم، از درصد مؤثر آن (resolveItemDiscountPercent) — گام ۱ پیوست ۱. */
export function computeCategoryDiscount(lineTotal: number, effectiveDiscountPercent: number): number {
  return Math.round((effectiveDiscountPercent / 100) * Math.max(0, lineTotal))
}

export function computeSponsorSplit(
  invoice: InvoiceTotals,
  alreadyUsedCeiling = 0,
  terms: SponsorTerms = DEFAULT_TERMS,
): SponsorSplit {
  const total = Math.max(0, Math.round(invoice.total))
  const discountAmount = Math.max(0, Math.round(invoice.discountAmount))
  const planEligibleBase = Math.max(0, Math.round(invoice.planEligibleBase))
  const used = Math.max(0, Math.round(alreadyUsedCeiling))

  const remainingBefore = Math.max(0, terms.ceilingPerPerson - used)
  const eligibleAmount = Math.min(remainingBefore, planEligibleBase)
  const excessAmount = planEligibleBase - eligibleAmount

  const sponsorAmount = Math.round((terms.companyPercent / 100) * eligibleAmount)

  // عمداً از تفریق، نه ضرب مستقیم: تضمین می‌کند جمع سه سهم دقیقاً برابر مبلغ فاکتور
  // بماند. با ضرب مستقیم، ارقام فرد یکی-دو تومان اختلاف می‌سازند و فاکتور ناتراز می‌شود.
  const customerAmount = total - discountAmount - sponsorAmount

  return {
    eligibleAmount,
    excessAmount,
    discountAmount,
    sponsorAmount,
    customerAmount,
    remainingCeiling: Math.max(0, remainingBefore - eligibleAmount),
  }
}

/**
 * بدون طرح شرکت پشتیبان — نه به این معنی که مشتری کد ملی نداده، بلکه هر حالتی که سهم
 * شرکت اصلاً محاسبه نمی‌شود (نمایشگاه/شرکت انتخاب نشده، یا کد ملی نداد). طبق پیوست ۱
 * بند ۱-۳: «مشتری آزاد: گام ۳ حذف می‌شود؛ تخفیف دسته سر جایش می‌ماند» — یعنی تخفیف
 * فروشگاهی مستقل از طرح همیشه اعمال می‌شود، فقط سهم شرکت صفر است.
 */
export function computeSplitWithoutSponsor(
  invoice: Pick<InvoiceTotals, 'total' | 'discountAmount'>,
): { discountAmount: number; customerAmount: number } {
  const total = Math.max(0, Math.round(invoice.total))
  const discountAmount = Math.max(0, Math.round(invoice.discountAmount))
  return { discountAmount, customerAmount: total - discountAmount }
}
