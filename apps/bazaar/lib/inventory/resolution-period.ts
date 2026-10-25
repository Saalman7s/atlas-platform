// فاز ۱۹ کارت ۱۳ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۹؛ PACK.md
// ق۳ + OQ-4 = ج): نتیجه‌دادن به مغایرتی که لحظهٔ ثبتش («الان»، ق۳ — ستون تاریخ رویداد
// روی InventoryDiscrepancy/StockMove نیست) داخل یک دورهٔ CLOSED سازمان می‌افتد.
//
// 🔴 OQ-4 = ج («انتخاب در لحظه، بازگشایی دستی»): کاربر بین دو گزینه انتخاب می‌کند —
// «دورهٔ جاری» یا «بازگشایی». مسیر «بازگشایی» این فایل را به هیچ API بازگشایی وصل
// نمی‌کند؛ فقط outcome را به صورتی برمی‌گرداند که روت (route.ts) بتواند کاربر را به
// صفحهٔ دوره بفرستد — صفر نوشتن روی AccountingPeriod، صفر صدازدن reopenPeriod. اگر
// فردا OQ-4 به الف تغییر کند، آن یک فایل/outcome تازه است، نه ویرایش همین یکی.
//
// 🔴 این فایل کاملاً خالص است — بدون `db`، بدون import از Prisma Client — دقیقاً همان
// مرزی که `preflightBlocksClose` (close-period.ts:73) و `checkReopenPreconditions`
// نگه می‌دارند؛ تست‌پذیر بدون تراکنش.
//
// چرا این تابع لازم است (و فقط یک رد با ۴۰۹ کافی نیست): تنها «ساعت» این مسیر لحظهٔ
// واقعی نوشتن است (ق۳) — StockMove ستون تاریخ رویداد ندارد و هرگز نباید داشته باشد
// (کامنت سر resolve-discrepancy.ts). اگر آن لحظه داخل یک دورهٔ CLOSED بیفتد (مثلاً
// دوره‌ای که مدیر مالی زودتر از پایان فصل بسته — همان شکاف سنجیدهٔ ق۱۲ پک)، تنها دو راه
// واقعی هست: کاربر همان دوره را بازگشایی کند، یا بپذیرد که ثبت در «دورهٔ جاری» (دوره‌ای
// که همین الان وضعیتش OPEN است) بیفتد. این فایل همان دو راه را به یک outcome گسسته
// تبدیل می‌کند؛ هیچ پیش‌فرض بی‌پرسشی در آن نیست (PACK.md قاعدهٔ ایستا).

/** زیرمجموعهٔ ستون‌های `AccountingPeriod` که این فایل لازم دارد — بدون import از Prisma. */
export interface ResolutionPeriodInfo {
  id: string
  status: 'OPEN' | 'CLOSED'
  jalaliYear: number
  quarter: number
  startDate: Date
  endDate: Date
}

/** گزینهٔ کاربر، از بدنهٔ درخواست — هرگز پیش‌فرض‌پذیر وقتی لازم است (پ۹/PACK.md). */
export type ResolutionPeriodChoice = 'CURRENT_PERIOD' | 'REOPEN'

export type ResolutionPeriodOutcome =
  /**
   * `now` خودش داخل هیچ دورهٔ CLOSED ای نیست (دورهٔ باز، یا هیچ دوره‌ای برای این بازه
   * ساخته نشده — همان شکاف ق۱۲ که کارت ۰۳ جای دیگری می‌بندد، نه این‌جا) — assertPeriodOpen
   * با همین effectiveAt (=همان `now` ورودی) بدون نیاز به هیچ انتخابی عبور می‌کند.
   */
  | { kind: 'current-period'; effectiveAt: Date; naturalPeriod: ResolutionPeriodInfo | null; targetPeriod: null }
  /**
   * `now` داخل یک دورهٔ CLOSED است و کاربر «دورهٔ جاری» را انتخاب کرده — اگر یک دورهٔ
   * OPEN دیگر وجود دارد، `effectiveAt` به بازهٔ همان دوره (جدیدترین OPEN بر اساس
   * startDate) محدود می‌شود؛ `naturalPeriod`/`targetPeriod` هر دو برای یادداشت
   * دوزبانهٔ ممیزی (کارت: «نام هر دو دوره») برگردانده می‌شوند.
   */
  | { kind: 'current-period'; effectiveAt: Date; naturalPeriod: ResolutionPeriodInfo; targetPeriod: ResolutionPeriodInfo }
  /** `now` داخل یک دورهٔ CLOSED است و بدنهٔ درخواست هیچ انتخابی نداشت — ۴۲۲، هیچ نوشتنی. */
  | { kind: 'choice-required'; naturalPeriod: ResolutionPeriodInfo }
  /** کاربر «بازگشایی» را انتخاب کرده — روت هیچ اثری نمی‌نویسد، فقط کاربر را هدایت می‌کند. */
  | { kind: 'reopen-required'; naturalPeriod: ResolutionPeriodInfo }
  /**
   * `now` داخل یک دورهٔ CLOSED است، کاربر «دورهٔ جاری» را خواسته، ولی هیچ دورهٔ دیگری
   * با وضعیت OPEN وجود ندارد — نه یک باگ، یک وضعیت واقعی سازمان (هیچ فصل تازه‌ای هنوز
   * ساخته نشده). «دورهٔ جاری» معنایی برای ثبت ندارد؛ تنها راهِ واقعی باقی‌مانده بازگشایی
   * همان دورهٔ بسته یا ساخت دستی یک دورهٔ تازه است (هر دو خارج از این فایل).
   */
  | { kind: 'no-open-period'; naturalPeriod: ResolutionPeriodInfo }

/**
 * `at` داخل کدام یک از `periods` می‌افتد؟ بازه‌ها طبق `jalaliQuarterRange` همیشه
 * غیرهم‌پوشان‌اند (ق۱۲ پک)، پس حداکثر یک تطبیق واقعی وجود دارد؛ `find` اولین را کافی
 * می‌داند.
 */
function periodContaining(at: Date, periods: readonly ResolutionPeriodInfo[]): ResolutionPeriodInfo | null {
  return periods.find((p) => p.startDate <= at && at <= p.endDate) ?? null
}

/** جدیدترین دورهٔ OPEN بر اساس `startDate` — «دورهٔ جاری» سازمان در این لحظه. */
function latestOpenPeriod(periods: readonly ResolutionPeriodInfo[]): ResolutionPeriodInfo | null {
  const open = periods.filter((p) => p.status === 'OPEN')
  if (open.length === 0) return null
  return open.reduce((latest, p) => (p.startDate > latest.startDate ? p : latest))
}

/** `at` را داخل `[period.startDate, period.endDate]` محدود می‌کند — خودِ بازه یک لحظهٔ
 *  معتبر برای عبور از `assertPeriodOpen` و برای ستون‌های تاریخ‌پذیر دیگر (occurredAt/
 *  invoiceDate) هر مسیر نوع نتیجه است. */
function clampToPeriod(at: Date, period: ResolutionPeriodInfo): Date {
  if (at < period.startDate) return period.startDate
  if (at > period.endDate) return period.endDate
  return at
}

/**
 * تابع خالص کارت ۱۳ — ورودی: «الان»، فهرست دوره‌های سازمان، انتخاب کاربر (اگر دادهباشد).
 * خروجی: یک outcome گسسته که روت باید دقیقاً روی آن switch کند، بدون هیچ شاخهٔ ضمنی.
 *
 * 🔴 هرگز reopenPeriod را صدا نمی‌زند و هرگز یک AccountingPeriod نمی‌نویسد — خودش فقط
 * محاسبه می‌کند؛ نوشتن (اگر OQ-4 روزی به الف تغییر کند) کار یک فایل دیگر است.
 */
export function decideResolutionPeriod(
  now: Date,
  periods: readonly ResolutionPeriodInfo[],
  choice: ResolutionPeriodChoice | null | undefined,
): ResolutionPeriodOutcome {
  const naturalPeriod = periodContaining(now, periods)

  // دورهٔ باز (یا هیچ دوره‌ای برای این بازه ساخته نشده) — همان رفتار امروز، بدون نیاز
  // به هیچ انتخابی. ق۱۲: نبودِ دوره یعنی assertPeriodOpen خودش هم عبور می‌کند.
  if (!naturalPeriod || naturalPeriod.status === 'OPEN') {
    return { kind: 'current-period', effectiveAt: now, naturalPeriod, targetPeriod: null }
  }

  // از این‌جا به بعد naturalPeriod حتماً CLOSED است — انتخاب اجباری (پ۹/PACK.md: هیچ
  // پیش‌فرض بی‌پرسش).
  if (!choice) return { kind: 'choice-required', naturalPeriod }

  if (choice === 'REOPEN') return { kind: 'reopen-required', naturalPeriod }

  // choice === 'CURRENT_PERIOD'
  const targetPeriod = latestOpenPeriod(periods)
  if (!targetPeriod) return { kind: 'no-open-period', naturalPeriod }

  return { kind: 'current-period', effectiveAt: clampToPeriod(now, targetPeriod), naturalPeriod, targetPeriod }
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

function periodLabel(period: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>): string {
  return `دورهٔ ${toPersianDigits(period.jalaliYear)} فصل ${toPersianDigits(period.quarter)}`
}

/**
 * پ۹ کارت: «وقتی اثر در دورهٔ باز جاری ثبت می‌شود، resolutionNote باید این را به فارسی
 * بگوید، با نام هر دو دوره.» مثال دقیق خودِ کارت: «مغایرت دورهٔ ۱۴۰۵ فصل ۲، اصلاح در
 * دورهٔ ۱۴۰۵ فصل ۳». خروجی این تابع با یک فاصله به یادداشت کاربر افزوده می‌شود (route.ts)،
 * نه جایگزین آن — توضیح کاربر هم باید بماند.
 */
export function crossPeriodNoteSuffix(
  naturalPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
  targetPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
): string {
  return `مغایرت ${periodLabel(naturalPeriod)}، اصلاح در ${periodLabel(targetPeriod)}`
}
