// فاز ۱۷ گام ۵ — پیش‌شرط‌های بازگشایی دورهٔ بسته (ق۱۴ پک، تصمیم فنی ۰۴ ۱۴۰۵/۰۷/۲۳؛
// بازبینی‌شده به ق۱۵، تصمیم فنی ۰۴ ۱۴۰۵/۰۷/۲۵ — کارت 14b).
//
// دورهٔ مالی بسته شده قطعاً قابل باز شدن هست، منتهی با پیش‌شرط‌هایی:
// ۱- سطح دسترسی با بالاترین سطح (مدیر مالی ارشد) مجاز به این کار می‌باشد
// ۲- بکاپ الزامی از همه دوره‌ها قبل از بازگشایی جهت جلوگیری از دست رفتن داده
// ۳- در صورت هر گونه تغییر، سند اختتامیه و افتتاحیه باید مجدد صادر گردد
//
// شرط ۲ (بکاپ) و شرط ۳ (`entriesReissueRequired`) کار کارت ۱۵ (ترانزکشن بازگشایی) است،
// نه این فایل. این‌جا فقط شرط ۱ و دو پیش‌شرط دیگری که ق۱۴ اضافه کرد بررسی می‌شود.
//
// 🔴 این ماژول خالص است — بدون `db`، بدون import از Prisma Client یا هر چیز دیگری که
// دانش دیتابیس با خودش بیاورد. جمع‌آوری «دوره‌های بعدی سازمان» و «تسویهٔ هر
// ProfitDistribution این دوره» کار فراخوان‌کننده (کارت ۱۵) است؛ این‌جا فقط روی دادهٔ
// ساده‌ای که از قبل جمع شده قضاوت می‌شود — همان مرز ق۶ پک بین فرمول و جمع‌آوری.
//
// ق۱۵ (۰۴، ۱۴۰۵/۰۷/۲۵) چهار یافتهٔ کارت ۱۴ را به دو دسته تقسیم کرد — هیچ‌کدام از
// دوره‌ها «غیرقابل بازگشایی» نیستند، فقط لازم است اخطار داده شود و با تاییدیهٔ کاربر
// سوپرادمین ادامه یابد:
//
//   رد (block) — بازگشایی اصلاً اتفاق نمی‌افتد:
//     ۱. نقش کاربر SUPER_ADMIN نیست (ق۱۵ ۱)
//     ۲. دوره CLOSED نیست (بازگشایی برای دورهٔ غیربسته معنا ندارد)
//
//   هشدار (warn) — بازگشایی با تاییدیهٔ صریح کاربر ادامه می‌یابد، نه رد می‌شود:
//     ۳. هر دورهٔ *بعدیِ* همان سازمان که CLOSED است (ق۲ بخش ۱ — openingInventoryValue
//        دورهٔ N+1 همان closingInventoryValue ذخیره‌شدهٔ دورهٔ N است؛ بازگشایی N زیر یک
//        N+1 بسته زنجیره را بی‌صدا می‌شکند مگر آن دوره هم بازگشایی و دوباره بسته شود) —
//        یک یافته به‌ازای هر دورهٔ بعدیِ بسته (ق۱۵ ۳)
//     ۴. هر ProfitDistribution این دوره که settlement = PAID دارد — نرم‌افزار این پول
//        را برنمی‌گرداند یا تعدیل نمی‌کند (ق۱۵ ۲)، یک یافته به‌ازای هر ذی‌نفع
//
// 🔴 هیچ یافتهٔ وابسته به زمان/سن دوره وجود ندارد و نباید اضافه شود (ق۱۵ ۴: «هیچ
// محدودیت زمانی نخواهد داشت»). یک دورهٔ ده‌ساله‌ی پیش هم فقط با همین دو هشدار
// بازگشایی می‌شود، نه رد.
//
// هر چهار بررسی همیشه اجرا می‌شود (بدون short-circuit)، تا یک بازگشایی با چند مشکل
// همزمان همهٔ آن‌ها را یک‌جا نشان بدهد، نه فقط اولی را.

/** زیرمجموعهٔ `Role` که این فایل لازم دارد — بدون import از Prisma Client (مرز purity). */
export type ReopenActorRole = 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR'

/** زیرمجموعهٔ `PeriodStatus`. */
export type ReopenPeriodStatus = 'OPEN' | 'CLOSED'

/** زیرمجموعهٔ `DistributionSettlement`. */
export type ReopenDistributionSettlement = 'PAID' | 'RETAINED'

export type ReopenFindingSeverity = 'block' | 'warn'

export type ReopenFindingCode =
  | 'NOT_SUPER_ADMIN'
  | 'PERIOD_NOT_CLOSED'
  | 'LATER_PERIOD_CLOSED'
  | 'DISTRIBUTION_PAID'

export interface ReopenFinding {
  code: ReopenFindingCode
  severity: ReopenFindingSeverity
  /**
   * شناسهٔ یکتای موضوع این یافته — فقط وقتی یک `code` می‌تواند بیش از یک‌بار در همان
   * فراخوانی رخ دهد (`LATER_PERIOD_CLOSED` به‌ازای هر دورهٔ بعدیِ بسته، `DISTRIBUTION_PAID`
   * به‌ازای هر ذی‌نفع). کلید تاییدیهٔ کارت ۱۵ ترکیب `code + ':' + subjectId` است، نه فقط
   * `code` — چون چند یافتهٔ هم‌کد باید جدا قابل تشخیص و جدا قابل تایید باشند.
   * برای یافته‌هایی که در یک فراخوانی بیش از یک‌بار رخ نمی‌دهند (`NOT_SUPER_ADMIN`،
   * `PERIOD_NOT_CLOSED`) این فیلد مقدار ندارد.
   */
  subjectId?: string
  /** پیام فارسی — همیشه فصل یا ذی‌نفع مقصر را نام می‌برد، هرگز فقط یک شمارش. */
  message: string
}

export interface ReopenPreconditionsPeriod {
  status: ReopenPeriodStatus
  jalaliYear: number
  quarter: number // ۱..۴
}

export interface ReopenPreconditionsLaterPeriod {
  jalaliYear: number
  quarter: number
  status: ReopenPeriodStatus
}

export interface ReopenPreconditionsDistribution {
  stakeholderId: string
  /** نام نمایشی ذی‌نفع — برای پیام «یافته» که هرگز فقط شمارش نمی‌دهد. */
  stakeholderName: string
  settlement: ReopenDistributionSettlement
  /**
   * مبلغ واقعاً پرداخت‌شده (تومان) — یعنی `total − lossRecoveryAmount` (ق۹)، نه سهم
   * ناخالص. فقط وقتی `settlement = PAID` در پیام استفاده می‌شود؛ برای `RETAINED` هیچ
   * یافته‌ای ساخته نمی‌شود پس مقدارش بی‌اثر است.
   */
  paidAmount: number
}

export interface CheckReopenPreconditionsInput {
  actorRole: ReopenActorRole
  period: ReopenPreconditionsPeriod
  /** هر دورهٔ دیگر همان سازمان — نه فقط آن‌هایی که فراخوان‌کننده «بعدی» تشخیص داده. */
  laterPeriods: ReopenPreconditionsLaterPeriod[]
  /** هر `ProfitDistribution` همین دوره. */
  distributions: ReopenPreconditionsDistribution[]
}

/**
 * نتیجهٔ بررسی — دو فهرست جدا، نه یک فهرست که فراخوان‌کننده مجبور باشد با فیلتر روی
 * `code` یا `severity` بفهمد کدام رد می‌کند و کدام فقط هشدار است. هر یافته هم علاوه بر
 * عضویتش در یکی از این دو فهرست، فیلد `severity` مطابق همان را حمل می‌کند — برای
 * مصرف‌کننده‌ای که دو فهرست را یک‌جا نمایش می‌دهد (مثلاً لاگ یا تاریخچهٔ فعالیت، ق۱۵ ۳)
 * و به تگ هر ردیف نیاز دارد، بدون آن‌که از عضویت در آرایه استنتاجش کند.
 */
export interface CheckReopenPreconditionsResult {
  /** بازگشایی رد می‌شود؛ خالی یعنی مجاز از نظر این دو شرط. */
  blockers: ReopenFinding[]
  /** بازگشایی مجاز است اما کاربر سوپرادمین باید هر کدام را صریحاً تایید کند (کارت ۱۵). */
  warnings: ReopenFinding[]
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

function periodLabel(jalaliYear: number, quarter: number): string {
  return `دورهٔ ${toPersianDigits(jalaliYear)} فصل ${toPersianDigits(quarter)}`
}

/** رتبهٔ قابل‌مقایسهٔ یک فصل جلالی — بزرگ‌تر یعنی جدیدتر. همان ایدیوم `jalaliQuarterOf`. */
function periodRank(jalaliYear: number, quarter: number): number {
  return jalaliYear * 4 + quarter
}

/**
 * مبلغ تومانی با رقم فارسی و جداکنندهٔ هزارتایی — همان ایدیومی که بقیهٔ `lib/periods` و
 * `lib/capital` برای اعداد در پیام خطا/هشدار به‌کار می‌برند (`close-period.ts`،
 * `collect-period-inputs.ts`، `share-settings.ts`: `n.toLocaleString('fa-IR')`).
 *
 * کارت `formatToman` (`app/(protected)/products/lib/format.ts`) را به‌عنوان گزینهٔ اول
 * نام برده بود؛ آن تابع خالص است اما در مسیر `app/` اپ نشسته، و هیچ فایل دیگری در
 * `lib/` از `app/` ایمپورت نمی‌کند (بررسی شد) — این مرز لایه‌ای را این‌جا نمی‌شکنیم.
 * این تابع محلی همان خروجی «رقم فارسی + جداکننده» را می‌دهد، به‌علاوهٔ واحد، بدون
 * وارونه کردن جهت وابستگی lib → app.
 */
function formatTomanFa(amount: number): string {
  return `${amount.toLocaleString('fa-IR')} تومان`
}

/**
 * پیش‌شرط‌های بازگشایی یک دورهٔ بسته — خالص، بدون DB.
 *
 * 🔴 ایمن به ورودی نادقیق: حتی اگر `laterPeriods` شامل دوره‌ای باشد که رتبه‌اش از
 * خودِ `period` بالاتر نیست (اشتباه فراخوان‌کننده در فیلتر «بعدی»)، این‌جا نادیده
 * گرفته می‌شود — تابع به رتبهٔ واقعی تکیه می‌کند، نه به این‌که فراخوان‌کننده درست
 * فیلتر کرده باشد. محافظ، نه بخشی از قرارداد — کارت ۱۵ باز هم باید فقط دوره‌های
 * واقعاً بعدی را پاس بدهد.
 */
export function checkReopenPreconditions(
  input: CheckReopenPreconditionsInput,
): CheckReopenPreconditionsResult {
  const blockers: ReopenFinding[] = []
  const warnings: ReopenFinding[] = []

  if (input.actorRole !== 'SUPER_ADMIN') {
    blockers.push({
      code: 'NOT_SUPER_ADMIN',
      severity: 'block',
      message: 'بازگشایی دورهٔ بسته فقط برای مدیر ارشد (SUPER_ADMIN) مجاز است.',
    })
  }

  if (input.period.status !== 'CLOSED') {
    blockers.push({
      code: 'PERIOD_NOT_CLOSED',
      severity: 'block',
      message: `${periodLabel(input.period.jalaliYear, input.period.quarter)} بسته نیست؛ بازگشایی فقط برای دورهٔ بسته معنا دارد.`,
    })
  }

  const thisRank = periodRank(input.period.jalaliYear, input.period.quarter)
  for (const later of input.laterPeriods) {
    if (later.status !== 'CLOSED') continue
    if (periodRank(later.jalaliYear, later.quarter) <= thisRank) continue
    warnings.push({
      code: 'LATER_PERIOD_CLOSED',
      severity: 'warn',
      subjectId: `${later.jalaliYear}-${later.quarter}`,
      message: `${periodLabel(later.jalaliYear, later.quarter)} بسته است؛ موجودی اول آن از موجودی پایان همین دوره گرفته شده. اگر همین دوره دوباره بسته شود، ${periodLabel(later.jalaliYear, later.quarter)} هم باید بازگشایی و دوباره بسته شود، وگرنه اعداد آن بر مبنای رقم قدیمی باقی می‌ماند.`,
    })
  }

  for (const distribution of input.distributions) {
    if (distribution.settlement !== 'PAID') continue
    warnings.push({
      code: 'DISTRIBUTION_PAID',
      severity: 'warn',
      subjectId: distribution.stakeholderId,
      message: `سهم «${distribution.stakeholderName}» از این دوره به مبلغ ${formatTomanFa(distribution.paidAmount)} قبلاً تسویه و پرداخت شده (PAID). نرم‌افزار این پرداخت را برنمی‌گرداند یا تعدیل نمی‌کند؛ برگشت یا تعدیل باید خارج از سامانه توسط مدیر و مدیر مالی حل شود. بستن دوبارهٔ این دوره توزیع سود تازه‌ای محاسبه خواهد کرد.`,
    })
  }

  return { blockers, warnings }
}
