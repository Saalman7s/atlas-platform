/**
 * محاسبهٔ سه سهم برگشتی — اصلاح‌شده طبق پیوست ۱ بند ۱-۲ سند sales-pricing-and-sponsor.md
 * (بازنویسی ۱۴۰۵/۰۶/۰۷): تخفیف دیگر سطح‌فاکتور نیست، هر InvoiceItem اسنپ‌شات تخفیف واقعی
 * خودش را دارد (discountAmount) — پس reversedDiscount دیگر به نسبت تخمین زده نمی‌شود،
 * از جمع مستقیم تخفیف واقعی اقلام برگشتی به‌دست می‌آید.
 *
 * ⚠️ قواعد گرد کردن (فاز ۵ بند ۳-۱، هنوز معتبر):
 *   - سهم سوم دیگر reversedDiscount نیست (چون آن حالا دقیق و مستقیم است)؛ حالا
 *     refundCustomer از تفریق محاسبه می‌شود، تا جمع سه سهم همیشه دقیقاً برابر مبلغ
 *     برگشتی بماند.
 *   - مرجوعی‌ای که کل فاکتور را تخلیه می‌کند (isExhausting): refundSponsor از باقیماندهٔ
 *     واقعی حساب می‌شود، نه از نسبت مستقل — تضمین می‌کند مجموع همهٔ مرجوعی‌ها دقیقاً
 *     برابر سه سهم فاکتور اصلی باشد. reversedDiscount چون همیشه دقیق است (جمع مستقیم
 *     اقلام)، این تضمین را خودکار و بدون نیاز به تفریق نگه می‌دارد.
 */

export interface InvoiceShares {
  customerAmount: number
  sponsorAmount: number
  discountAmount: number
  eligibleAmount: number
  total: number
}

export interface PreviousReturnTotals {
  refundCustomer: number
  refundSponsor: number
  reversedDiscount: number
  eligibleAmount: number
}

export interface ReturnLineItem {
  lineTotal: number
  /** اسنپ‌شات واقعی تخفیف این ردیف برگشتی — اگر بخشی از qty یک InvoiceItem برگردد،
   *  فراخوان باید discountAmount را به همان نسبت qty از قبل حساب کرده باشد */
  discountAmount: number
}

export interface ReturnSplit {
  refundCustomer: number
  refundSponsor: number
  reversedDiscount: number
  eligibleAmount: number
  totalAmount: number
}

/**
 * @param returnItems - اقلام برگشتی این مرجوعی (مبلغ و تخفیف واقعی هرکدام)
 * @param invoice     - سه سهم و کل فاکتور اصلی
 * @param previous    - مجموع سهم‌های مرجوعی‌های CONFIRMED قبلی همین فاکتور
 * @param isExhausting - آیا این مرجوعی آخرین است و همهٔ موجودی فاکتور را تخلیه می‌کند؟
 */
export function computeReturnSplit(
  returnItems: ReturnLineItem[],
  invoice: InvoiceShares,
  previous: PreviousReturnTotals,
  isExhausting: boolean,
): ReturnSplit {
  const totalAmount = returnItems.reduce((sum, item) => sum + Math.max(0, item.lineTotal), 0)
  // مستقیم و دقیق — دیگر تخمینی نیست، پس نیازی به «تفریق برای دقت» ندارد
  const reversedDiscount = returnItems.reduce((sum, item) => sum + Math.max(0, item.discountAmount), 0)

  let refundSponsor: number
  let eligibleAmount: number
  if (isExhausting) {
    refundSponsor = invoice.sponsorAmount - previous.refundSponsor
    eligibleAmount = invoice.eligibleAmount - previous.eligibleAmount
  } else {
    const ratio = invoice.total > 0 ? totalAmount / invoice.total : 0
    refundSponsor = Math.round(invoice.sponsorAmount * ratio)
    eligibleAmount = Math.round(invoice.eligibleAmount * ratio)
  }

  // از تفریق، نه ضرب مستقیم — تضمین می‌کند جمع سه سهم دقیقاً برابر totalAmount بماند
  const refundCustomer = totalAmount - reversedDiscount - refundSponsor

  return { refundCustomer, refundSponsor, reversedDiscount, eligibleAmount, totalAmount }
}
