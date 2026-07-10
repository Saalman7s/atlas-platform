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

const PERSIAN_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

/**
 * نام ماه شمسی واقعی متناظر با یک شماره‌ی قسط (1-based)، بر اساس تاریخ فاکتور.
 * مثلاً اگر فاکتور در تیر صادر شده باشد، قسط شماره‌ی ۳ متعلق به شهریور است.
 */
export function getInstallmentMonthName(invoiceDate: Date | string, installmentMonth: number): string {
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }

  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(invoiceDate))

  const invoiceYear = parseInt(persianToEnglish(parts.find(p => p.type === 'year')?.value || '0'))
  const invoiceMonth = parseInt(persianToEnglish(parts.find(p => p.type === 'month')?.value || '1'))

  // ماه صفر-پایه (0-11) + آفست قسط
  const zeroBasedTarget = (invoiceMonth - 1) + (installmentMonth - 1)
  const targetMonthIndex = ((zeroBasedTarget % 12) + 12) % 12
  const targetYear = invoiceYear + Math.floor(zeroBasedTarget / 12)

  return `${PERSIAN_MONTH_NAMES[targetMonthIndex]} ${targetYear.toLocaleString('fa-IR', { useGrouping: false })}`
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
  // تبدیل اعداد فارسی به انگلیسی
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }
  
  // استخراج سال و ماه شمسی از تاریخ فاکتور
  const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(invoiceDate))
  
  const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
  const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
  
  // استخراج سال و ماه شمسی امروز
  const nowParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date())
  
  const nowYear = parseInt(persianToEnglish(nowParts.find(p => p.type === 'year')?.value || '0'))
  const nowMonth = parseInt(persianToEnglish(nowParts.find(p => p.type === 'month')?.value || '0'))
  
  // محاسبه تفاوت ماه‌های شمسی
  const yearDiff = nowYear - invoiceYear
  const monthDiff = nowMonth - invoiceMonth
  const totalMonthsDiff = yearDiff * 12 + monthDiff
  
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
  // تبدیل اعداد فارسی به انگلیسی
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }
  
  // استخراج سال و ماه شمسی از تاریخ فاکتور
  const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(invoiceDate))
  
  const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
  const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
  
  // استخراج سال و ماه شمسی امروز
  const nowParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date())
  
  const nowYear = parseInt(persianToEnglish(nowParts.find(p => p.type === 'year')?.value || '0'))
  const nowMonth = parseInt(persianToEnglish(nowParts.find(p => p.type === 'month')?.value || '0'))
  
  // محاسبه تفاوت ماه‌های شمسی
  const yearDiff = nowYear - invoiceYear
  const monthDiff = nowMonth - invoiceMonth
  const totalMonthsDiff = yearDiff * 12 + monthDiff
  
  // فقط ماه‌های گذشته قابل پرداخت هستند (نه ماه جاری)
  // مثال: در خرداد (ماه 3)، فقط فروردین (ماه 1) و اردیبهشت (ماه 2) قابل پرداخت هستند
  return paymentMonth < totalMonthsDiff + 1
}
