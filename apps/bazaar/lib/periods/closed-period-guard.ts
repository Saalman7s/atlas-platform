// فاز ۱۷ گام ۵ (ق۷ پک): یک دورهٔ بسته‌شده هیچ سند قابل‌تاریخ‌گذاری‌به‌عقبی نمی‌پذیرد.
//
// سند بند ۴-۳ توضیح می‌دهد که روش میانگین موزون **دوره‌ای** به این خاطر انتخاب شده که
// فاکتور حمل/گمرک همیشه **بعد از** کالا می‌رسد و تا پایان فصل مهلت دارد — ولی ساکت است
// دربارهٔ فاکتوری که **بعد از بستن** می‌رسد. اگر بگذاریم، یک هزینهٔ PRODUCT_COST روی
// فاکتور خریدِ تأییدشده در دورهٔ بسته سرشکن می‌شود، `allocatedExpense` آن فاکتور بالا
// می‌رود، و طبق BRIEF ت۶ (اسنپ‌شات بسته هرگز دوباره محاسبه نمی‌شود) هیچ عدد منتشرشده‌ای
// هرگز تکان نمی‌خورد — پول بی‌صدا گم می‌شود. تصمیم: رد با ۴۰۹، نه پذیرش خاموش (ق۷ پک).
//
// 🔴 این محافظ فقط چهار نوع سندی را می‌پوشاند که تاریخشان کاربرپسند است: تأیید فاکتور
// خرید (`invoiceDate`)، تأیید سند تولید (`producedAt`)، ثبت/حذف سند هزینه (`occurredAt`)،
// ثبت/ویرایش/حذف پرداخت خروجی (`paidAt`). مسیر فروش/مرجوعی POS عمداً این محافظ را
// نمی‌گیرد — `Invoice.confirmedAt`/`SalesReturn.confirmedAt` همیشه «همین لحظه»اند، پس
// فروش هرگز در دورهٔ بسته نمی‌افتد؛ گرفتن این قفل روی مسیر پرفشار صندوق فقط صف‌بندی‌اش
// می‌کرد بدون هیچ فایده‌ای (ق۵ پک).
//
// 🔴 ق۱۴ (بازگشایی): این محافظ فقط روی `status = CLOSED` شرط می‌بندد. دوره‌ای که
// بازگشایی شده دوباره `OPEN` است و این محافظ برایش هیچ کاری نمی‌کند — همان نتیجه‌ای که
// بازگشایی برایش ساخته شده. `reopenCount`/`entriesReissueRequired` عمداً در شرط زیر
// نیستند.
import type { Prisma } from '@prisma/bazaar-client'
import { periodCloseLockKey } from '@/lib/periods/period-lock'

type Tx = Prisma.TransactionClient

/** پرتاب می‌شود وقتی `at` داخل یک `AccountingPeriod` با وضعیت CLOSED می‌افتد. */
export class ClosedPeriodError extends Error {
  constructor(
    public readonly jalaliYear: number,
    public readonly quarter: number,
  ) {
    super(`CLOSED_PERIOD:${jalaliYear}:${quarter}`)
  }
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

/**
 * پیام ۴۰۹ که دورهٔ مقصر را نام می‌برد (ق۷ پک). `docLabel` نوع سند فراخوان‌کننده است
 * («سند»، «هزینه»، «پرداخت») — همان نوع تمایزی که خودِ ق۷ بین «این سند» و «این هزینه»
 * قائل شده.
 */
export function closedPeriodMessage(jalaliYear: number, quarter: number, docLabel: string): string {
  return `دورهٔ ${toPersianDigits(jalaliYear)} فصل ${toPersianDigits(quarter)} بسته شده است؛ این ${docLabel} باید در دورهٔ باز ثبت شود`
}

/**
 * `at` در یک دورهٔ CLOSED سازمان می‌افتد؟ اگر بله، `ClosedPeriodError` پرتاب می‌شود.
 *
 * 🔴 باید داخل `$transaction` موجودِ فراخوان‌کننده و **پیش از هر نوشتن** صدا زده شود
 * (`tx`، نه `db`). این تابع اول `pg_advisory_xact_lock` روی همان کلیدی می‌گیرد که
 * بستن دوره می‌گیرد (`periodCloseLockKey`، وارد شده — هرگز دوباره تایپ نشده) — یک قفل
 * *xact* که در پایان تراکنش خودش آزاد می‌شود، فقط وقتی چیزی حفاظت می‌کند که همان
 * تراکنش روی آن بسته شده باشد؛ وگرنه یک بستن دوره که همزمان شروع شده همین الان بین
 * قفل و خواندنِ زیر جا خوش می‌کند. نتیجه: یک تأیید/ثبت یا کاملاً پیش از بستن تمام
 * می‌شود (و در اسنپ‌شات شمرده می‌شود) یا کاملاً بعدش (و این‌جا رد می‌شود).
 */
export async function assertPeriodOpen(tx: Tx, organizationId: string, at: Date): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(organizationId)}))`

  const closed = await tx.accountingPeriod.findFirst({
    where: {
      organizationId,
      status: 'CLOSED',
      startDate: { lte: at },
      endDate: { gte: at },
    },
    select: { jalaliYear: true, quarter: true },
  })
  if (closed) throw new ClosedPeriodError(closed.jalaliYear, closed.quarter)
}
