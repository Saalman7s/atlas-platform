/**
 * محاسبات خرید اعتباری
 */

export interface PurchaseTerms {
  totalAmount: number
  downPayment: number
  installmentCount: number
  serviceFeeRate: number  // از تنظیمات سامانه (مثلاً 0.02 = 2%)
}

export interface CalculatedTerms {
  serviceFee: number
  remainingAmount: number
  installmentValue: number
  monthAmount: number
}

/**
 * محاسبه شرایط خرید اعتباری
 * 
 * @param terms - شرایط ورودی
 * @returns شرایط محاسبه شده
 */
export function calculatePurchaseTerms(
  terms: PurchaseTerms
): CalculatedTerms {
  // 1. محاسبه هزینه خدمات
  const serviceFee = Math.floor(terms.totalAmount * terms.serviceFeeRate)
  
  // 2. مبلغ باقیمانده (شامل هزینه خدمات)
  const remainingAmount = terms.totalAmount - terms.downPayment + serviceFee
  
  // 3. اگر یک‌قسطه باشد، کل مبلغ در ماه اول پرداخت می‌شود
  if (terms.installmentCount <= 1) {
    return { serviceFee, remainingAmount, installmentValue: 0, monthAmount: remainingAmount }
  }
  
  // 4. قسط ماهیانه استاندارد (رُند به 100,000 تومان = 1,000,000 ریال)
  // روش: FLOOR (به سمت پایین)
  const installmentValue = Math.floor(
    remainingAmount / terms.installmentCount / 1000000
  ) * 1000000
  
  // 5. مبلغ ماه اول (شامل باقیمانده رُندسازی)
  const monthAmount = remainingAmount - (installmentValue * terms.installmentCount)
  
  return {
    serviceFee,
    remainingAmount,
    installmentValue,
    monthAmount
  }
}

/**
 * فرمت کردن مبلغ به فرمت فارسی
 */
export function formatCurrency(amount: number): string {
  return amount.toLocaleString('fa-IR')
}

/**
 * محاسبه مبلغ کل قابل پرداخت (برای نمایش)
 */
export function calculateTotalPayable(
  totalAmount: number,
  downPayment: number,
  serviceFee: number
): number {
  return totalAmount - downPayment + serviceFee
}

/**
 * محاسبه مبلغ قابل پرداخت در ماه جاری
 * 
 * @param installmentValue - مبلغ قسط ماهیانه استاندارد
 * @param monthAmount - مبلغ اضافی ماه اول
 * @param currentMonth - شماره ماه جاری (1-based)
 * @returns مبلغ قابل پرداخت در این ماه
 */
export function getCurrentMonthPayment(
  installmentValue: number,
  monthAmount: number,
  currentMonth: number
): number {
  return currentMonth === 1 ? installmentValue + monthAmount : installmentValue
}
