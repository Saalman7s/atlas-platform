/**
 * محاسبهٔ سه سهم برگشتی به نسبت فاکتور اصلی.
 *
 * ⚠️ قواعد گرد کردن (فاز ۵ بند ۳-۱):
 *   - داخل هر مرجوعی: سهم سوم (reversedDiscount) از تفریق محاسبه می‌شود، نه ضرب مستقیم.
 *   - مرجوعی‌ای که کل فاکتور را تخلیه می‌کند (isExhausting): هر سه سهم از باقیماندهٔ
 *     واقعی حساب می‌شوند، نه از نسبت مستقل — تضمین می‌کند مجموع همهٔ مرجوعی‌ها
 *     دقیقاً برابر سه سهم فاکتور اصلی باشد.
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

export interface ReturnSplit {
  refundCustomer: number
  refundSponsor: number
  reversedDiscount: number
  eligibleAmount: number
  totalAmount: number
}

/**
 * @param returnLineTotal - مبلغ اقلام برگشتی (مجموع qty × unitPrice)
 * @param invoice         - سه سهم و کل فاکتور اصلی
 * @param previous        - مجموع سهم‌های مرجوعی‌های CONFIRMED قبلی همین فاکتور
 * @param isExhausting    - آیا این مرجوعی آخرین است و همهٔ موجودی فاکتور را تخلیه می‌کند؟
 */
export function computeReturnSplit(
  returnLineTotal: number,
  invoice: InvoiceShares,
  previous: PreviousReturnTotals,
  isExhausting: boolean,
): ReturnSplit {
  const totalAmount = Math.max(0, returnLineTotal)

  if (isExhausting) {
    const refundCustomer = invoice.customerAmount - previous.refundCustomer
    const refundSponsor = invoice.sponsorAmount - previous.refundSponsor
    const reversedDiscount = totalAmount - refundCustomer - refundSponsor
    const eligibleAmount = invoice.eligibleAmount - previous.eligibleAmount
    return { refundCustomer, refundSponsor, reversedDiscount, eligibleAmount, totalAmount }
  }

  const ratio = invoice.total > 0 ? returnLineTotal / invoice.total : 0
  const refundSponsor = Math.round(invoice.sponsorAmount * ratio)
  const refundCustomer = Math.round(invoice.customerAmount * ratio)
  const reversedDiscount = totalAmount - refundCustomer - refundSponsor
  const eligibleAmount = Math.round(invoice.eligibleAmount * ratio)

  return { refundCustomer, refundSponsor, reversedDiscount, eligibleAmount, totalAmount }
}
