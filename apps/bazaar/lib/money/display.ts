// کارت ۰۳ — هستهٔ نمایش مبلغ: یک قالب‌بند، یک تجزیه‌گر، واحد-آگاه.
// spec: docs/bazaar/tasks/rial/PACK.md §«۳»،«۴»،«۵» · §Inventory C ردیف ۱–۲
//
// 🔴 هر مقدار دریافتی/خروجی این فایل همیشه **ریال** است. واحد فقط خاصیتِ *نمایش*
// است، نه خودِ عدد — همان قرارداد showCostCenterAsSubsidiary (lib/store-settings.ts).
// این فایل `Prisma.Decimal` نمی‌شناسد؛ مرز Decimal→number قبلاً در lib/money/decimal.ts
// (کارت ۰۱b) بسته شده — اگر صدا‌زننده‌ای Decimal دارد، همان صدا‌زننده خراب است.
//
// الگوی قالب‌بندی/برچسب: lib/accounting/format.ts (`formatRial`/`RIAL_UNIT_LABEL`) —
// عیناً همان قرارداد locale (`fa-IR`) این‌جا هم به کار رفته؛ تفاوت این‌جا با آن فایل در
// دو چیز است: این‌جا واحد (ریال/تومان) انتخابی است، نه ثابت، و ورودی/خروجی `number`
// است نه `string`ِ گرفته‌شده از BigInt.

export type MoneySurface = 'SCREEN' | 'PRINT'

export interface MoneyDisplay {
  unit: 'RIAL' | 'TOMAN'
  unitLabel: string
}

export interface MoneyDisplaySettings {
  displayTomanInsteadOfRial: boolean
  tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP'
}

export const RIAL_LABEL = 'ریال'
export const TOMAN_LABEL = 'تومان'

/**
 * تنها جایی که تنظیم «نمایش تومان» تفسیر می‌شود. جدول کامل (OQ-5 = الف، OQ-8):
 *
 * | displayTomanInsteadOfRial | tomanDisplayScope   | surface        | نتیجه |
 * |---|---|---|---|
 * | false | (هر مقدار)        | (هر کدام)      | ریال  |
 * | true  | WHOLE_APP         | SCREEN یا PRINT | تومان |
 * | true  | INVOICE_AND_PRINT | PRINT          | تومان |
 * | true  | INVOICE_AND_PRINT | SCREEN         | ریال  |
 *
 * 🔴 `'PRINT'` فقط دو سطح است، در کل برنامه، هر دو کارت ۰۵: فیش فروش
 * (`invoices/[id]/receipt/**`) و برگهٔ چاپ لیبل (`barcode-assign/print/**`).
 * `reports/financial-statements/page.tsx` و `shifts/components/shift-report.tsx`
 * چاپ می‌شوند ولی `'SCREEN'`اند — فهرست را بر اساس واژهٔ «چاپ» در مسیر گسترش ندهید.
 */
export function resolveMoneyDisplay(
  settings: MoneyDisplaySettings,
  surface: MoneySurface,
): MoneyDisplay {
  if (!settings.displayTomanInsteadOfRial) {
    return { unit: 'RIAL', unitLabel: RIAL_LABEL }
  }
  if (settings.tomanDisplayScope === 'WHOLE_APP') {
    return { unit: 'TOMAN', unitLabel: TOMAN_LABEL }
  }
  // INVOICE_AND_PRINT: فقط سطح PRINT تومان می‌بیند
  if (surface === 'PRINT') {
    return { unit: 'TOMAN', unitLabel: TOMAN_LABEL }
  }
  return { unit: 'RIAL', unitLabel: RIAL_LABEL }
}

/**
 * مقدار ریالی را برای نمایش قالب‌بندی می‌کند. `null`/`undefined` → `'—'`
 * (رفتار قدیمی `formatToman`، نگه داشته شده).
 *
 * زیر `TOMAN`: بر ۱۰ تقسیم و حداکثر یک رقم اعشار نشان داده می‌شود (OQ-6).
 * 🔴 بدون گرد کردن/`Math.round`/برش: هر مقدار ریالی صحیح وقتی بر ۱۰ تقسیم شود حداکثر
 * یک رقم اعشار دارد، پس این تبدیل همیشه دقیق است — `۱۲٬۳۴۵ → '۱٬۲۳۴٫۵ تومان'`،
 * `۱۲٬۳۵۰ → '۱٬۲۳۵ تومان'` بدون `٫۰` اضافه.
 */
export function formatMoney(rial: number | null | undefined, display: MoneyDisplay): string {
  if (rial === null || rial === undefined) return '—'
  const amount = display.unit === 'TOMAN' ? rial / 10 : rial
  return `${amount.toLocaleString('fa-IR', { maximumFractionDigits: 1 })} ${display.unitLabel}`
}

/** رقم فارسی → رقم لاتین */
function asciiDigit(persianDigit: string): string {
  return String(persianDigit.codePointAt(0)! - 0x6f0)
}

/**
 * اعداد/جداکننده‌های فارسی را به معادل لاتین برمی‌گرداند تا خروجی `formatMoney`
 * بتواند دوباره وارد `parseMoneyInput` شود (تست round-trip).
 */
function normalizeNumeral(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, asciiDigit)
    .replace(/[٬,\s]/g, '') // جداکنندهٔ هزارتایی فارسی/لاتین و فاصله
    .replace(/٫/g, '.') // جداکنندهٔ اعشار فارسی
}

/**
 * ورودی کاربر را به **ریال** تجزیه می‌کند. زیر `RIAL`: رفتار قدیمی `parseTomanInput`
 * — فقط رقم‌ها نگه داشته می‌شوند. زیر `TOMAN`: ×۱۰ — بند «خط باز» (NQ-3) پایین.
 */
export function parseMoneyInput(raw: string, display: MoneyDisplay): number | null {
  const normalized = normalizeNumeral(raw)

  if (display.unit === 'RIAL') {
    // کارت ۰۳b — علامت منفی فقط اگر در ابتدا باشد شناسایی می‌شود (مثلاً نتیجهٔ
    // واگذاری دارایی زیر ریال)؛ رفتار قبلی (فقط رقم‌ها) برای همهٔ ورودی‌های
    // بدون علامت دست‌نخورده می‌ماند.
    const digits = normalized.replace(/[^\d]/g, '')
    if (!digits) return null
    const value = Number(digits)
    return normalized.trimStart().startsWith('-') ? -value : value
  }

  // NQ-3 = الف — «یک رقم اعشار تومان پذیرفته شود»: حداکثر یک رقم بعد از نقطه
  // گرفته می‌شود و با ضرب صحیح (نه شناور) به ریال تبدیل می‌شود تا بی‌اتلاف باشد.
  // «۱۲۳۴٫۵ تومان» ⇒ ۱۲٬۳۴۵ ریال. رقم‌های اعشاری بیشتر از یک نادیده گرفته می‌شوند —
  // کنترل تعداد رقم‌های قابل تایپ کار سایت‌های ورودی (کارت‌های ۰۶/۰۷/۱۰) است.
  const match = normalized.match(/^(-?)(\d*)(?:\.(\d))?/)
  if (!match) return null
  const [, sign, intPart, decDigit] = match
  if (!intPart && !decDigit) return null
  const magnitudeRial = Number(intPart || '0') * 10 + Number(decDigit || '0')
  return sign === '-' ? -magnitudeRial : magnitudeRial
}

/**
 * متن کمکیِ OQ-9=ب: زیر `TOMAN`، معادل ریالی مقدار **پارس‌شده** را برمی‌گرداند تا
 * ۱۴ محل ورودی در کارت‌های ۰۶/۰۷/۱۰ عبارت خودشان را دوباره اختراع نکنند. زیر
 * `RIAL` چیزی نشان‌دادن لازم نیست، پس `null`.
 */
export function rialEquivalentHint(rial: number | null, display: MoneyDisplay): string | null {
  if (display.unit === 'RIAL' || rial === null) return null
  return `معادل ${rial.toLocaleString('fa-IR')} ${RIAL_LABEL}`
}

/**
 * کارت ۰۳b — خروجی قابل‌ویرایش برای یک `<input>` کنترل‌شده: برخلاف `formatMoney`
 * بدون برچسب واحد و بدون جداکنندهٔ هزارتایی/ارقام فارسی است — ارقام لاتین خام،
 * با نقطهٔ اعشار معمولی زیر `TOMAN` — تا
 * `parseMoneyInput(formatMoneyInputValue(x, d), d) === x` دقیقاً برقرار بماند،
 * نه با شانس بلکه با ریاضی صحیح (بدون `parseFloat`/`Math.round`)، هم‌خانوادهٔ
 * برنچ `TOMAN` خودِ `parseMoneyInput` (NQ-3 = الف).
 *
 * `null`/`undefined` → `''` (فیلد خالی). `0` → `'0'` (فیلدهای موجود با ۰ مقداردهی
 * اولیه می‌شوند).
 */
export function formatMoneyInputValue(
  rial: number | null | undefined,
  display: MoneyDisplay,
): string {
  if (rial === null || rial === undefined) return ''
  if (display.unit === 'RIAL') {
    return String(rial)
  }
  const sign = rial < 0 ? '-' : ''
  const abs = Math.abs(rial)
  const intPart = Math.trunc(abs / 10)
  const decDigit = abs % 10
  return decDigit === 0 ? `${sign}${intPart}` : `${sign}${intPart}.${decDigit}`
}
