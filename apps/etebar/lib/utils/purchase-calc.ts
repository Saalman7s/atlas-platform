/**
 * محاسبات خرید اعتباری
 */
import { addJalaliMonths, getJalaliMonth, getJalaliYear, jalaliMonthName, jalaliMonthsBetween } from '@atlas/persian-date'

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
 * نام ماه شمسی واقعی متناظر با یک شماره‌ی قسط (1-based)، بر اساس تاریخ فاکتور.
 * مثلاً اگر فاکتور در تیر صادر شده باشد، قسط شماره‌ی ۳ متعلق به شهریور است.
 */
export function getInstallmentMonthName(invoiceDate: Date | string, installmentMonth: number): string {
  const d = new Date(invoiceDate)
  const invoiceYear = getJalaliYear(d)
  const invoiceMonth = getJalaliMonth(d)
  const target = addJalaliMonths({ year: invoiceYear, month: invoiceMonth }, installmentMonth - 1)

  return `${jalaliMonthName(target.month)} ${target.year.toLocaleString('fa-IR', { useGrouping: false })}`
}

/**
 * محاسبه و فرمت درصد هزینه خدمات از روی مقادیر واقعی ذخیره‌شده در دیتابیس
 * (نه یک درصد هاردکد در فرانت) — چون نرخ ممکن است در طول زمان تغییر کرده باشد
 * و هر خرید باید نرخ واقعی خودش را نشان دهد.
 */
export function formatServiceFeeRate(serviceFee: number, totalAmount: number): string {
  if (!totalAmount || totalAmount <= 0) return '—'
  const rate = (serviceFee / totalAmount) * 100
  const rounded = Math.round(rate * 10) / 10
  return `${rounded.toLocaleString('fa-IR')}%`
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

/**
 * محاسبه شماره ماه جاری بر اساس تاریخ فاکتور
 * 
 * @param invoiceDate - تاریخ صدور فاکتور
 * @param installmentCount - تعداد کل اقساط
 * @returns شماره ماه جاری (1-based) که نباید از installmentCount بیشتر شود
 */
export function calculateCurrentMonthNumber(
  invoiceDate: Date,
  installmentCount: number
): number {
  // استخراج سال و ماه شمسی از تاریخ فاکتور و امروز، و تفاوت آن‌ها بر حسب ماه
  const invoiceDateObj = new Date(invoiceDate)
  const totalMonthsDiff = jalaliMonthsBetween(
    { year: getJalaliYear(invoiceDateObj), month: getJalaliMonth(invoiceDateObj) },
    { year: getJalaliYear(), month: getJalaliMonth() },
  )

  // ماه جاری = تفاوت ماه‌ها + 1 (چون از ماه اول شروع می‌شود)
  const currentMonth = totalMonthsDiff + 1

  // نباید از تعداد اقساط بیشتر شود
  return Math.min(Math.max(currentMonth, 1), installmentCount)
}

/**
 * بررسی اینکه آیا امکان پرداخت قسط در ماه جاری وجود دارد
 * نکته: فقط اقساط ماه‌های گذشته قابل پرداخت هستند، نه ماه جاری
 * 
 * @param invoiceDate - تاریخ صدور فاکتور
 * @param paymentMonth - شماره ماه قسطی که قرار است پرداخت شود
 * @returns true اگر ماه پرداخت رسیده باشد
 */
export function canPayInstallmentMonth(
  invoiceDate: Date,
  paymentMonth: number
): boolean {
  // استخراج سال و ماه شمسی از تاریخ فاکتور و امروز، و تفاوت آن‌ها بر حسب ماه
  const invoiceDateObj = new Date(invoiceDate)
  const totalMonthsDiff = jalaliMonthsBetween(
    { year: getJalaliYear(invoiceDateObj), month: getJalaliMonth(invoiceDateObj) },
    { year: getJalaliYear(), month: getJalaliMonth() },
  )

  // فقط ماه‌های گذشته قابل پرداخت هستند (نه ماه جاری)
  // مثال: در خرداد (ماه 3)، فقط فروردین (ماه 1) و اردیبهشت (ماه 2) قابل پرداخت هستند
  return paymentMonth < totalMonthsDiff + 1
}
