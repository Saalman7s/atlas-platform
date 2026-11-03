// فاز ۱۷ گام ۵ (سند بخش ۵-۲، تلهٔ ۶-۱): ویرایش/حذف پرداخت خروجی.
//
// 🔴 هستهٔ سخت کار: هر پرداخت روی فاکتور **تأییدشده** می‌تواند تا دو دفتر تکان داده
// باشد — `CONTRIBUTION` (اگر `paidByStakeholderId` داشت) و `CREDIT_CLOSE` (اگر بابت
// فاکتور خرید بود). پیش از اعمال هر تغییری، هر دو **حذف و از نو ساخته** می‌شوند — نه
// patch جزئی مبلغشان — چون تغییر `paidByStakeholderId` یعنی CONTRIBUTION باید به
// ذی‌نفع دیگری منتقل شود و تغییر مبلغ یعنی سهم هر شریک از CREDIT_CLOSE عوض می‌شود؛
// patch جزئی این دو را با هم درست درنمی‌آورد (docs/bazaar/features/purchasing-costing-and-investors.md).
//
// ⚠️ حذف CapitalMove فقط برای حرکت‌های همین پرداخت (`paymentOutId`) است — به
// `CREDIT_OPEN` که به `purchaseInvoiceId` گره خورده (مالِ تأیید فاکتور) دست نمی‌زنیم.
//
// `closeCreditForPayment` (lib/capital/credit-moves.ts) خودش مانده‌های باز را از روی
// جمع تمام CREDIT_OPEN/CREDIT_CLOSE موجود فاکتور می‌خواند — پس صرفاً حذف کردن
// CREDIT_CLOSE قدیمی این پرداخت، مانده را به‌طور خودکار به‌اندازهٔ همان پرداخت باز
// می‌کند و صدا زدن دوباره‌اش با مبلغ/تاریخ تازه، سهم‌ها را از نو و درست تقسیم می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import { closeCreditForPayment } from '@/lib/capital/credit-moves'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import { toRial, sumRial } from '@/lib/money/decimal'
import type { Prisma } from '@prisma/bazaar-client'

import { formatMoney, resolveMoneyDisplay } from '@/lib/money/display'
const paymentOutUpdateSchema = z.object({
  amount: z.number().int('مبلغ باید عدد صحیح باشد').min(1, 'مبلغ باید بزرگ‌تر از صفر باشد').optional(),
  method: z.enum(['CASH', 'CARD_TRANSFER', 'CARD_READER']).optional(),
  paidAt: z.string().min(1, 'تاریخ پرداخت الزامی است').optional(),
  paidByStakeholderId: z.string().trim().nullable().optional(),
  ref: z.string().trim().nullable().optional(),
  cardMask: z.string().trim().nullable().optional(),
  note: z.string().trim().nullable().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.paymentOut.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      amount: true,
      paidAt: true,
      paidByStakeholderId: true,
      purchaseInvoiceId: true,
      expenseDocId: true,
    },
  })
  if (!existing) return jsonError('پرداخت یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = paymentOutUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const nextAmount = data.amount ?? existing.amount
  const nextPaidAt = data.paidAt ? startOfTehranDay(new Date(data.paidAt)) : existing.paidAt
  if (Number.isNaN(nextPaidAt.getTime())) return jsonError('تاریخ پرداخت نامعتبر است', 422)
  const nextStakeholderId =
    data.paidByStakeholderId !== undefined
      ? data.paidByStakeholderId?.trim() || null
      : existing.paidByStakeholderId

  // همان چک POST (payments-out/route.ts): بدون آن، آوردهٔ نقدی می‌توانست برای سازمانی
  // ساخته شود که ماژول سرمایه‌اش خاموش است.
  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureCapital: true, displayTomanInsteadOfRial: true, tomanDisplayScope: true },
  })
  if (!organization) return jsonError('سازمان یافت نشد', 404)
  if (nextStakeholderId && !organization.featureCapital) {
    return jsonError('این سازمان ماژول سرمایه را فعال نکرده است — آوردهٔ نقدی امکان‌پذیر نیست', 422)
  }
  if (nextStakeholderId) {
    const stakeholder = await db.stakeholder.findFirst({
      where: { id: nextStakeholderId, organizationId },
      select: { id: true },
    })
    if (!stakeholder) return jsonError('ذی‌نفع یافت نشد', 404)
  }

  try {
    const updated = await db.$transaction(async (tx) => {
      // ق۷ پک: دورهٔ بسته‌ای که `nextPaidAt` داخلش می‌افتد این ویرایش را رد می‌کند —
      // چه تاریخ عوض شده باشد چه نه (ویرایش مبلغ/ذی‌نفع روی پرداختی که تاریخش از قبل
      // در دورهٔ بسته افتاده هم همان نشت را دارد). پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, nextPaidAt)

      // 'DRAFT' | 'CONFIRMED' | null (null = این پرداخت بابت سند هزینه است)
      let invoiceStatus: string | null = null

      if (existing.purchaseInvoiceId) {
        // همان قفل ردیف POST — تا ویرایش هم‌زمان این پرداخت با تأیید/حذف فاکتور
        // سریالایز شود، نه با هم برخورد کنند.
        // کارت ۰۱c — مثل POST: `"total"` حالا `numeric(20,0)` ⟹ `Prisma.Decimal`
        // واقعی، نه `number`. تبدیل به ریال همین یک‌جا، همان لحظهٔ خوانش.
        const rows = await tx.$queryRaw<{ total: Prisma.Decimal; status: string }[]>`
          SELECT "total", "status"::text AS "status"
          FROM "PurchaseInvoice"
          WHERE "id" = ${existing.purchaseInvoiceId} AND "organizationId" = ${organizationId}
          FOR UPDATE
        `
        const row = rows[0]
        if (!row) throw new Error('NOT_FOUND_INVOICE')
        if (row.status === 'CANCELLED') throw new Error('INVOICE_CANCELLED')
        invoiceStatus = row.status
        const invoiceTotal = toRial(row.total)

        const paidSum = await tx.paymentOut.aggregate({
          where: { purchaseInvoiceId: existing.purchaseInvoiceId, id: { not: existing.id } },
          _sum: { amount: true },
        })
        const otherPaid = sumRial(paidSum._sum.amount)
        if (otherPaid + nextAmount > invoiceTotal) {
          throw new Error(`OVERPAY_INVOICE:${invoiceTotal - otherPaid}`)
        }
      }

      if (existing.expenseDocId) {
        const doc = await tx.expenseDoc.findFirst({
          where: { id: existing.expenseDocId, organizationId },
          select: { id: true, amount: true },
        })
        if (!doc) throw new Error('NOT_FOUND_EXPENSE')
        const paidSum = await tx.paymentOut.aggregate({
          where: { expenseDocId: existing.expenseDocId, id: { not: existing.id } },
          _sum: { amount: true },
        })
        const otherPaid = sumRial(paidSum._sum.amount)
        if (otherPaid + nextAmount > doc.amount) {
          throw new Error(`OVERPAY_EXPENSE:${doc.amount - otherPaid}`)
        }
      }

      // 🔴 اول حذف — چه پیش‌نویس چه تأییدشده. برای پرداخت روی پیش‌نویس این deleteMany
      // بدون اثر است (تلهٔ ۱، credit-moves.ts: آن پرداخت هیچ CapitalMove‌ای نساخته).
      await tx.capitalMove.deleteMany({ where: { paymentOutId: existing.id } })

      const payment = await tx.paymentOut.update({
        where: { id: existing.id },
        data: {
          amount: nextAmount,
          ...(data.method ? { method: data.method } : {}),
          paidAt: nextPaidAt,
          paidByStakeholderId: nextStakeholderId,
          ...(data.ref !== undefined ? { ref: data.ref?.trim() || null } : {}),
          ...(data.cardMask !== undefined ? { cardMask: data.cardMask?.trim() || null } : {}),
          ...(data.note !== undefined ? { note: data.note?.trim() || null } : {}),
        },
      })

      // سند هزینه هیچ مرحلهٔ میانی «پیش‌نویس» ندارد، پس invoiceStatus === null برایش
      // همیشه از این شرط عبور می‌کند — دقیقاً رفتار POST.
      const invoiceConfirmedOrNone = invoiceStatus === null || invoiceStatus === 'CONFIRMED'

      if (invoiceConfirmedOrNone && nextStakeholderId) {
        await tx.capitalMove.create({
          data: {
            organizationId,
            stakeholderId: nextStakeholderId,
            kind: 'CONTRIBUTION',
            amount: nextAmount,
            occurredAt: nextPaidAt,
            purchaseInvoiceId: existing.purchaseInvoiceId,
            paymentOutId: payment.id,
            createdById: user.id,
          },
        })
      }

      // فقط فاکتور خرید تأییدشده آوردهٔ اعتباری قطع می‌کند — نه سند هزینه (تلهٔ credit-moves.ts).
      if (existing.purchaseInvoiceId && invoiceStatus === 'CONFIRMED' && organization.featureCapital) {
        await closeCreditForPayment(tx, {
          organizationId,
          purchaseInvoiceId: existing.purchaseInvoiceId,
          paymentOutId: payment.id,
          amount: nextAmount,
          paidAt: nextPaidAt,
          createdById: user.id,
        })
      }

      return payment
    })

    const full = await db.paymentOut.findUnique({
      where: { id: updated.id },
      include: {
        purchaseInvoice: { select: { id: true, number: true, total: true } },
        expenseDoc: { select: { id: true, title: true, amount: true } },
        paidByStakeholder: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ success: true, data: full })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'پرداخت'), 409)
    }
    const message = (err as Error).message
    const [code, remaining] = message.split(':')
    switch (code) {
      case 'NOT_FOUND_INVOICE':
        return jsonError('فاکتور خرید یافت نشد', 404)
      case 'INVOICE_CANCELLED':
        return jsonError('این فاکتور باطل شده است — ویرایش پرداخت ممکن نیست', 409)
      case 'OVERPAY_INVOICE': {
        const display = resolveMoneyDisplay(organization, 'SCREEN')
        return jsonError(
          `مبلغ از مانده بیشتر است — مانده این فاکتور ${formatMoney(Number(remaining), display)} است`,
          422,
        )
      }
      case 'NOT_FOUND_EXPENSE':
        return jsonError('سند هزینه یافت نشد', 404)
      case 'OVERPAY_EXPENSE': {
        const display = resolveMoneyDisplay(organization, 'SCREEN')
        return jsonError(
          `مبلغ از مانده بیشتر است — مانده این هزینه ${formatMoney(Number(remaining), display)} است`,
          422,
        )
      }
      default:
        throw err
    }
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.paymentOut.findFirst({
    where: { id, organizationId },
    select: { id: true, purchaseInvoiceId: true, paidAt: true },
  })
  if (!existing) return jsonError('پرداخت یافت نشد', 404)

  try {
    await db.$transaction(async (tx) => {
      // ق۷ پک: حذف یک پرداخت که `paidAt`ش در دورهٔ بسته می‌افتد همان نشت را دارد —
      // CREDIT_CLOSE/CONTRIBUTION مربوطه حذف می‌شود و ماندهٔ آن دوره دیگر با اسنپ‌شات
      // منتشرشده‌اش نمی‌خواند. پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, existing.paidAt)

      if (existing.purchaseInvoiceId) {
        const rows = await tx.$queryRaw<{ status: string }[]>`
          SELECT "status"::text AS "status"
          FROM "PurchaseInvoice"
          WHERE "id" = ${existing.purchaseInvoiceId} AND "organizationId" = ${organizationId}
          FOR UPDATE
        `
        if (rows[0]?.status === 'CANCELLED') throw new Error('INVOICE_CANCELLED')
      }

      // 🔴 CapitalMove این پرداخت اول حذف می‌شود — CREDIT_CLOSE/CONTRIBUTION مربوط به
      // همین paymentOutId، نه CREDIT_OPEN فاکتور. با ON DELETE SET NULL روی
      // CapitalMove.paymentOutId، بدون این حذف صریح، حذف PaymentOut این حرکت‌ها را
      // یتیم (paymentOutId=null) رها می‌کرد، نه پاک — مانده را غلط نگه می‌داشت.
      await tx.capitalMove.deleteMany({ where: { paymentOutId: existing.id } })
      await tx.paymentOut.delete({ where: { id: existing.id } })
    })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'پرداخت'), 409)
    }
    const message = (err as Error).message
    if (message === 'INVOICE_CANCELLED') {
      return jsonError('این فاکتور باطل شده است — حذف پرداخت ممکن نیست', 409)
    }
    throw err
  }

  return NextResponse.json({ success: true })
}
