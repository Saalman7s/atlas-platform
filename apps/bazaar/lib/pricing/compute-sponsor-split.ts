/**
 * تقسیم پرداخت فاکتور بین شرکت پشتیبان، مشتری، و تخفیف ما.
 * قاعده و اعداد تأییدشده: docs/bazaar/PHASE3.md بخش ب (۱۴۰۵/۰۶/۰۶).
 *
 *   تا سقف (پیش‌فرض ۵٬۰۰۰٬۰۰۰ تومان):  شرکت ۴۰٪ | مشتری ۴۰٪ | تخفیف ما ۲۰٪
 *   مازاد بر سقف:                       شرکت  ۰٪ | مشتری ۸۰٪ | تخفیف ما ۲۰٪
 *
 * ⚠️ سقف **مجموع خریدهای هر کد ملی در کل نمایشگاه** است، نه هر فاکتور جدا.
 * ⚠️ مبنا **مبلغ کل فاکتور پیش از تخفیف ۲۰٪** است.
 * ⚠️ رفتار سقف پله‌ای است نه پرتگاهی: فاکتور بالای سقف، بخش زیر سقفش را از دست نمی‌دهد.
 *
 * همهٔ مبالغ تومان و صحیح‌اند.
 */

export interface SponsorTerms {
  /** درصد سهم شرکت در بخش مشمول */
  companyPercent: number
  /** درصد تخفیف ما، روی کل فاکتور */
  discountPercent: number
  /** سقف مبلغ مشمول به‌ازای هر شخص، در کل رویداد */
  ceilingPerPerson: number
}

export const DEFAULT_TERMS: SponsorTerms = {
  companyPercent: 40,
  discountPercent: 20,
  ceilingPerPerson: 5_000_000,
}

export interface SponsorSplit {
  /** بخشی از فاکتور که زیر سقف قرار گرفت و شرکت در آن شریک است */
  eligibleAmount: number
  /** بخشی که از سقف بیرون ماند */
  excessAmount: number
  /** تخفیف ما */
  discountAmount: number
  /** سهم شرکت پشتیبان */
  sponsorAmount: number
  /** سهم پرداختی مشتری */
  customerAmount: number
  /** باقیماندهٔ سقف این شخص پس از این فاکتور */
  remainingCeiling: number
}

export function computeSponsorSplit(
  invoiceTotal: number,
  alreadyUsedCeiling = 0,
  terms: SponsorTerms = DEFAULT_TERMS
): SponsorSplit {
  const total = Math.max(0, Math.round(invoiceTotal))
  const used = Math.max(0, Math.round(alreadyUsedCeiling))

  const remainingBefore = Math.max(0, terms.ceilingPerPerson - used)
  const eligibleAmount = Math.min(remainingBefore, total)
  const excessAmount = total - eligibleAmount

  const discountAmount = Math.round((terms.discountPercent / 100) * total)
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

/** فاکتور بدون کد ملی — شرکت شریک نیست. تخفیف ما طبق تصمیم باز سند فاز ۳ اعمال می‌شود. */
export function computeSplitWithoutSponsor(
  invoiceTotal: number,
  applyOurDiscount: boolean,
  terms: SponsorTerms = DEFAULT_TERMS
): SponsorSplit {
  const total = Math.max(0, Math.round(invoiceTotal))
  const discountAmount = applyOurDiscount
    ? Math.round((terms.discountPercent / 100) * total)
    : 0
  return {
    eligibleAmount: 0,
    excessAmount: total,
    discountAmount,
    sponsorAmount: 0,
    customerAmount: total - discountAmount,
    remainingCeiling: Math.max(0, terms.ceilingPerPerson),
  }
}
