// فاز ۱۷ گام ۵ — پیش‌شرط‌های بازگشایی دورهٔ بسته (ق۱۴ پک، تصمیم فنی ۰۴ ۱۴۰۵/۰۷/۲۳):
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
// چهار یافته، به همین ترتیب (ق۱۴):
//   ۱. نقش کاربر SUPER_ADMIN نیست
//   ۲. دوره CLOSED نیست (بازگشایی برای دورهٔ غیربسته معنا ندارد)
//   ۳. هر دورهٔ *بعدیِ* همان سازمان که CLOSED است (ق۲ بخش ۱ — openingInventoryValue
//      دورهٔ N+1 همان closingInventoryValue ذخیره‌شدهٔ دورهٔ N است؛ بازگشایی N زیر یک
//      N+1 بسته زنجیره را بی‌صدا می‌شکند — کاربر از جدیدترین دوره شروع می‌کند)
//   ۴. هر ProfitDistribution این دوره که settlement = PAID دارد (ق۱۴ pack — پول از
//      مسیر PaymentOut بیرون رفته و schema هیچ نوعی برای پس‌گرفتنش ندارد؛ WITHDRAWAL
//      معنای دیگری دارد، ق۸)
//
// هر چهار بررسی همیشه اجرا می‌شود (بدون short-circuit)، تا یک بازگشایی با چند مشکل
// همزمان همهٔ آن‌ها را یک‌جا نشان بدهد، نه فقط اولی را.

/** زیرمجموعهٔ `Role` که این فایل لازم دارد — بدون import از Prisma Client (مرز purity). */
export type ReopenActorRole = 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR'

/** زیرمجموعهٔ `PeriodStatus`. */
export type ReopenPeriodStatus = 'OPEN' | 'CLOSED'

/** زیرمجموعهٔ `DistributionSettlement`. */
export type ReopenDistributionSettlement = 'PAID' | 'RETAINED'

export type ReopenFindingCode =
  | 'NOT_SUPER_ADMIN'
  | 'PERIOD_NOT_CLOSED'
  | 'LATER_PERIOD_CLOSED'
  | 'DISTRIBUTION_PAID'

export interface ReopenFinding {
  code: ReopenFindingCode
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
}

export interface CheckReopenPreconditionsInput {
  actorRole: ReopenActorRole
  period: ReopenPreconditionsPeriod
  /** هر دورهٔ دیگر همان سازمان — نه فقط آن‌هایی که فراخوان‌کننده «بعدی» تشخیص داده. */
  laterPeriods: ReopenPreconditionsLaterPeriod[]
  /** هر `ProfitDistribution` همین دوره. */
  distributions: ReopenPreconditionsDistribution[]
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
 * پیش‌شرط‌های بازگشایی یک دورهٔ بسته — خالص، بدون DB.
 *
 * 🔴 ایمن به ورودی نادقیق: حتی اگر `laterPeriods` شامل دوره‌ای باشد که رتبه‌اش از
 * خودِ `period` بالاتر نیست (اشتباه فراخوان‌کننده در فیلتر «بعدی»)، این‌جا نادیده
 * گرفته می‌شود — تابع به رتبهٔ واقعی تکیه می‌کند، نه به این‌که فراخوان‌کننده درست
 * فیلتر کرده باشد. محافظ، نه بخشی از قرارداد — کارت ۱۵ باز هم باید فقط دوره‌های
 * واقعاً بعدی را پاس بدهد.
 */
export function checkReopenPreconditions(input: CheckReopenPreconditionsInput): ReopenFinding[] {
  const findings: ReopenFinding[] = []

  if (input.actorRole !== 'SUPER_ADMIN') {
    findings.push({
      code: 'NOT_SUPER_ADMIN',
      message: 'بازگشایی دورهٔ بسته فقط برای مدیر ارشد (SUPER_ADMIN) مجاز است.',
    })
  }

  if (input.period.status !== 'CLOSED') {
    findings.push({
      code: 'PERIOD_NOT_CLOSED',
      message: `${periodLabel(input.period.jalaliYear, input.period.quarter)} بسته نیست؛ بازگشایی فقط برای دورهٔ بسته معنا دارد.`,
    })
  }

  const thisRank = periodRank(input.period.jalaliYear, input.period.quarter)
  for (const later of input.laterPeriods) {
    if (later.status !== 'CLOSED') continue
    if (periodRank(later.jalaliYear, later.quarter) <= thisRank) continue
    findings.push({
      code: 'LATER_PERIOD_CLOSED',
      message: `${periodLabel(later.jalaliYear, later.quarter)} بسته است؛ موجودی اول آن از موجودی پایان همین دوره گرفته شده — بازگشایی باید از جدیدترین دورهٔ بسته شروع شود.`,
    })
  }

  for (const distribution of input.distributions) {
    if (distribution.settlement !== 'PAID') continue
    findings.push({
      code: 'DISTRIBUTION_PAID',
      message: `سهم «${distribution.stakeholderName}» از این دوره قبلاً تسویه و پرداخت شده (PAID)؛ این وجه مسیر بازگشت در سامانه ندارد.`,
    })
  }

  return findings
}
