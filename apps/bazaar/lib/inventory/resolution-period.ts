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
//
// 🔴 کارت 13b (۰۴، ۱۴۰۵/۰۸/۰۳): «هیچ اثری هرگز دیرتر از الان ثبت نمی‌شود» — پرسیده شد
// «دورهٔ باز هنوز شروع نشده (فصل ۳ زود بسته شده، امروز هنوز فصل ۳ است، فصل ۴ باز است) —
// اثر کدام تاریخ می‌خورد؟» پاسخ: «در این حالت رد شود». پس وقتی `targetPeriod`
// (جدیدترین دورهٔ OPEN) از `now` دیرتر شروع می‌شود، دیگر هرگز به startDate آن
// clamp نمی‌کنیم — یک outcome نام‌دار تازه (`open-period-not-started`) برمی‌گردد و
// روت با ۴۰۹ رد می‌کند؛ کاربر فقط می‌تواند دورهٔ بسته را بازگشایی کند.
//
// شاخهٔ متقارن (`targetPeriod` پیش از `now` تمام شده — دورهٔ قدیمی‌تری بازگشایی شده
// درحالی‌که دورهٔ بعدی‌اش هنوز CLOSED مانده) **رخ‌دادنی** است: `checkReopenPreconditions`
// (`lib/periods/reopen-preconditions.ts:185-191`, کد `LATER_PERIOD_CLOSED`) این حالت را
// فقط `warn` می‌کند، نه `block` — یک SUPER_ADMIN با تاییدیهٔ صریح می‌تواند دورهٔ قدیمی‌تر
// را بازگشایی کند درحالی‌که دورهٔ بعدی‌اش بسته می‌ماند. گزارش کارت 13b این را به‌عنوان
// پرسش باز برای ۰۴ ثبت می‌کند؛ این فایل هیچ تاریخی برای آن انتخاب نمی‌کند — فقط
// `open-period-in-past` برمی‌گرداند.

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
  | { kind: 'current-period'; effectiveAt: Date; naturalPeriod: ResolutionPeriodInfo | null }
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
   * کارت 13b (۰۴، ۱۴۰۵/۰۸/۰۳ — «در این حالت رد شود»): کاربر «دورهٔ جاری» را خواسته،
   * جدیدترین دورهٔ OPEN وجود دارد ولی هنوز شروع نشده (startDate آن از `now` دیرتر
   * است) — یعنی اثر دیرتر از «الان» ثبت می‌شود، که هرگز مجاز نیست. هیچ clamp ای به
   * startDate آن انجام نمی‌شود؛ تنها راه کاربر بازگشایی همان دورهٔ CLOSED طبیعی است.
   */
  | { kind: 'open-period-not-started'; naturalPeriod: ResolutionPeriodInfo; targetPeriod: ResolutionPeriodInfo }
  /**
   * کارت 13b: کاربر «دورهٔ جاری» را خواسته، جدیدترین دورهٔ OPEN وجود دارد ولی پیش از
   * `now` به پایان رسیده — یک دورهٔ قدیمی‌تر که بازگشایی شده درحالی‌که دورهٔ بعدی‌اش
   * (طبیعیِ «الان») هنوز CLOSED مانده (`checkReopenPreconditions` فقط `warn` می‌کند،
   * `block` نمی‌کند — رخ‌دادنی است). این فایل هیچ تاریخی برای این حالت انتخاب نمی‌کند؛
   * گزارش کارت 13b آن را به‌عنوان پرسش باز برای ۰۴ ثبت می‌کند.
   */
  | { kind: 'open-period-in-past'; naturalPeriod: ResolutionPeriodInfo; targetPeriod: ResolutionPeriodInfo }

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
    return { kind: 'current-period', effectiveAt: now, naturalPeriod }
  }

  // از این‌جا به بعد naturalPeriod حتماً CLOSED است — انتخاب اجباری (پ۹/PACK.md: هیچ
  // پیش‌فرض بی‌پرسش).
  if (!choice) return { kind: 'choice-required', naturalPeriod }

  if (choice === 'REOPEN') return { kind: 'reopen-required', naturalPeriod }

  // choice === 'CURRENT_PERIOD'
  const targetPeriod = latestOpenPeriod(periods)
  if (!targetPeriod) return { kind: 'no-open-period', naturalPeriod }

  // کارت 13b: هیچ‌وقت `now` را به بازهٔ `targetPeriod` clamp نمی‌کنیم. چون دوره‌ها
  // هم‌پوشان نیستند (ق۱۲) و `naturalPeriod` ≠ `targetPeriod` از قبل «الان» را در خود
  // دارد، `targetPeriod` یا کامل بعد از «الان» شروع می‌شود یا کامل پیش از آن تمام
  // می‌شود — این دو شاخه، نه یک سومی که «الان» را هم بپوشاند.
  if (now < targetPeriod.startDate) return { kind: 'open-period-not-started', naturalPeriod, targetPeriod }
  if (now > targetPeriod.endDate) return { kind: 'open-period-in-past', naturalPeriod, targetPeriod }

  // دفاعی صرف — طبق توضیح بالا رخ‌دادنی نیست مگر یک جای دیگر این مرز (عدم هم‌پوشانی
  // دوره‌ها) را نقض کند؛ در آن صورت هم نوشتن effectiveAt = now (نه clamp) درست‌ترین
  // رفتار است، چون «الان» خودش داخل targetPeriod واقع شده.
  return { kind: 'current-period', effectiveAt: now, naturalPeriod }
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

function periodLabel(period: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>): string {
  return `دورهٔ ${toPersianDigits(period.jalaliYear)} فصل ${toPersianDigits(period.quarter)}`
}

/**
 * کارت 13b — پیام ۴۰۹ برای outcome `open-period-not-started`: «دورهٔ جاری» معنا ندارد
 * چون جدیدترین دورهٔ OPEN هنوز شروع نشده؛ تنها راه بازگشایی همان دورهٔ CLOSED طبیعی است.
 * همان سبک `closedPeriodMessage` (`lib/periods/closed-period-guard.ts`) — نام هر دو
 * دوره، فارسی، بدون هیچ شمارش بی‌نام.
 */
export function openPeriodNotStartedMessage(
  naturalPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
  targetPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
): string {
  return (
    `${periodLabel(naturalPeriod)} بسته است و ${periodLabel(targetPeriod)} (جدیدترین دورهٔ باز) هنوز شروع نشده؛ ` +
    `ثبت نتیجه در «دورهٔ جاری» یعنی اثر دیرتر از الان بخورد که مجاز نیست — برای ادامه، ${periodLabel(naturalPeriod)} را بازگشایی کنید`
  )
}

/**
 * کارت 13b — پیام ۴۰۹ برای outcome `open-period-in-past`: جدیدترین دورهٔ OPEN پیش از
 * «الان» تمام شده (دورهٔ قدیمی‌تری بازگشایی شده درحالی‌که دورهٔ بعدی‌اش هنوز CLOSED
 * مانده). این فایل برای این حالت تاریخی انتخاب نمی‌کند — گزارش کارت 13b آن را به‌عنوان
 * پرسش باز برای ۰۴ ثبت می‌کند؛ این پیام فقط وضعیت را توصیف می‌کند.
 */
export function openPeriodInPastMessage(
  naturalPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
  targetPeriod: Pick<ResolutionPeriodInfo, 'jalaliYear' | 'quarter'>,
): string {
  return (
    `${periodLabel(naturalPeriod)} بسته است و جدیدترین دورهٔ باز (${periodLabel(targetPeriod)}) پیش از الان به پایان رسیده؛ ` +
    `این حالت هنوز تصمیم‌گیری نشده — با مدیر سامانه در میان بگذارید`
  )
}
