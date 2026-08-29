/**
 * نقد مورد انتظار در صندوق هنگام بستن شیفت — فاز ۷.
 * خالص و ایزوله، بدون اثرات جانبی.
 *
 *   نقد انتظاری = موجودی ابتدایی
 *               + Σ پرداخت‌های CASH موفق شیفت
 *               − Σ استرداد نقدی شیفت (refundCustomer مرجوعی‌های تأییدشده)
 *
 * نسیه و کارت‌به‌کارت در «نقد انتظاری» نمی‌آیند — پول در کشو نیست.
 */
export function computeExpectedCash(params: {
  openingCash: number
  cashPaymentsTotal: number
  cashRefundsTotal: number
}): number {
  const opening = Math.max(0, Math.round(params.openingCash))
  const inflow  = Math.max(0, Math.round(params.cashPaymentsTotal))
  const outflow = Math.max(0, Math.round(params.cashRefundsTotal))
  return opening + inflow - outflow
}
