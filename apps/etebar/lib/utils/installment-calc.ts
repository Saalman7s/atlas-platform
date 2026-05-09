/**
 * محاسبه مبلغ قسط استاندارد (installmentValue) و مبلغ این ماه (monthAmount)
 *
 * قانون رُندسازی (از فایل نمونه واقعی):
 *   installmentValue = FLOOR(remainingAmount / count / 1,000,000) × 1,000,000
 *   monthAmount      = remainingAmount − installmentValue × count
 *
 * مثال‌ها (منطبق با فایل ارسالی به امور مالی):
 *   36,500,000 / 1 قسط  → IV=0,          month=36,500,000   (یک‌قسطه = همه به این ماه)
 *  180,000,000 / 6 قسط  → IV=30,000,000, month=0            (رُند کامل)
 *  182,200,000 / 6 قسط  → IV=30,000,000, month=2,200,000    (باقی‌مانده به این ماه)
 *
 * تجمیع در گزارش به مالی (per personnel):
 *   مبلغ این ماه  = Σ monthAmount   (همه installmentهای آن پرسنل)
 *   مبلغ جاری    = Σ installmentValue
 *   مانده کل     = Σ remainingAmount
 */

const ROUND_UNIT = 1_000_000 // ریال (= 100,000 تومان)

export function calcInstallmentBreakdown(
  remainingAmount: number,
  installmentCount: number
): { installmentValue: number; monthAmount: number } {
  if (installmentCount <= 1) {
    // یک‌قسطه: کل مبلغ در همان ماه اول پرداخت می‌شود
    return { installmentValue: 0, monthAmount: remainingAmount }
  }
  const installmentValue =
    Math.floor(remainingAmount / installmentCount / ROUND_UNIT) * ROUND_UNIT
  const monthAmount = remainingAmount - installmentValue * installmentCount
  return { installmentValue, monthAmount: Math.max(0, monthAmount) }
}
