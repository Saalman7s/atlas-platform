/**
 * شیفتِ باز کاربر را تضمین می‌کند — به‌جای باز/بستن دستی (۱۴۰۵/۰۶/۱۲، به درخواست سعید).
 *
 * قاعده:
 *   • اولین فاکتور یا پیش‌فاکتورِ هر کاربر در هر روز، خودش شیفت را باز می‌کند.
 *   • شیفتی که از روزهای قبل باز مانده، در «آخرین لحظهٔ روزِ خودش» بسته می‌شود، نه الان —
 *     وگرنه فروش دیروز به ساعت امروز مهر می‌خورد و گزارش روزانه به هم می‌ریزد.
 *
 * ⚠️ بستن تنبل است، نه cron: بازار cron ندارد و اضافه‌کردنش برای یک کار روزانه گران است.
 * پس هر بار که شیفت فعال لمس می‌شود (ثبت فاکتور، ثبت پرداخت، خواندن شیفت فعال) اگر شیفت
 * کهنه بود همان‌جا بسته می‌شود. نتیجه از نظر داده یکی است؛ فقط `closedAt` در لحظهٔ لمس
 * نوشته می‌شود نه در نیمه‌شب — و چون `closedAt` را روی پایان همان روز ست می‌کنیم، حتی
 * همین تفاوت هم در داده دیده نمی‌شود.
 *
 * ⚠️ `countedCash`/`difference` عمداً null می‌مانند: هیچ‌کس کشو را نشمرده. فقط
 * `expectedCash` نوشته می‌شود تا اگر بعداً کسی خواست مغایرت بگیرد عدد مرجع را داشته باشد.
 * مغایرت‌گیری واقعی همچنان از صفحهٔ شیفت‌ها و با شمارش دستی انجام می‌شود.
 */
import type { Prisma } from '@prisma/bazaar-client'
import { computeExpectedCash } from './compute-expected-cash'
import { isStaleShift } from './is-stale-shift'
import { endOfTehranDay } from '../reports/date-range'

const AUTO_CLOSE_NOTE = 'بسته‌شدن خودکار در پایان روز'

type ShiftRow = { id: string; openedAt: Date; openingCash: number; openedById: string }

/**
 * شیفت کهنه را می‌بندد و شناسهٔ آن را برمی‌گرداند. فقط از `ensureOpenShift` و
 * `/api/shifts/active` صدا زده می‌شود.
 */
export async function autoCloseStaleShift(
  tx: Prisma.TransactionClient,
  params: { organizationId: string; shift: ShiftRow },
): Promise<void> {
  const { organizationId, shift } = params

  const [cashPaymentsAgg, cashRefundsAgg] = await Promise.all([
    tx.payment.aggregate({
      where: { shiftId: shift.id, method: 'CASH', status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    tx.salesReturn.aggregate({
      where: { organizationId, status: 'CONFIRMED', confirmedAt: { gte: shift.openedAt } },
      _sum: { refundCustomer: true },
    }),
  ])

  const expectedCash = computeExpectedCash({
    openingCash: shift.openingCash,
    cashPaymentsTotal: cashPaymentsAgg._sum.amount ?? 0,
    cashRefundsTotal: cashRefundsAgg._sum.refundCustomer ?? 0,
  })

  await tx.shift.update({
    where: { id: shift.id },
    data: {
      status: 'CLOSED',
      // پایان روزِ خودِ شیفت، نه «الان» — همان چیزی که یک cron نیمه‌شب می‌نوشت
      closedAt: endOfTehranDay(shift.openedAt),
      closedById: shift.openedById,
      expectedCash,
      note: AUTO_CLOSE_NOTE,
    },
  })
}

/**
 * شیفت باز و «امروزیِ» کاربر را برمی‌گرداند؛ اگر نبود می‌سازد.
 * باید داخل همان تراکنشی صدا زده شود که فاکتور/پرداخت در آن ثبت می‌شود.
 */
export async function ensureOpenShift(
  tx: Prisma.TransactionClient,
  params: { organizationId: string; userId: string; now?: Date },
): Promise<{ id: string }> {
  const { organizationId, userId, now = new Date() } = params

  // قفل مشورتی روی (سازمان، کاربر): دو فروش هم‌زمانِ یک اپراتور نباید دو شیفت بسازند.
  // همان الگوی قفل شمارهٔ فاکتور — کلید باریک، پس اپراتورهای دیگر معطل نمی‌شوند.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`shift:${organizationId}:${userId}`}))`

  const existing = await tx.shift.findFirst({
    where: { openedById: userId, organizationId, status: 'OPEN' },
    orderBy: { openedAt: 'desc' },
  })

  if (existing && !isStaleShift(existing.openedAt, now)) return { id: existing.id }

  if (existing) await autoCloseStaleShift(tx, { organizationId, shift: existing })

  // موجودی ابتدایی صفر: شیفت خودکار است و کسی کشو را نشمرده. اگر فروشگاه با پول خرد
  // شروع کند، مدیر همان عدد را از صفحهٔ شیفت‌ها اصلاح می‌کند.
  const created = await tx.shift.create({
    data: { organizationId, openedById: userId, openingCash: 0 },
  })

  return { id: created.id }
}
