// فاز ۱۷ گام ۱ و ۴ (سند بند ۳-۱، ۵-۱، ۵-۲): پرداخت **خروجی**.
//
// عمداً جدا از `/api/payments` که فقط سمت فروش است و به `Invoice` گره خورده.
//
// ⚠️ تلهٔ ۶-۱ — این مسیر می‌تواند تا سه دفتر را هم‌زمان تکان دهد و **همه در یک
// `$transaction`**‌اند:
//   ۱. خود `PaymentOut` (بدهی تأمین‌کننده کم می‌شود)
//   ۲. اگر `paidByStakeholderId` پر باشد ⟹ `CapitalMove` نوع CONTRIBUTION (آوردهٔ نقدی)
//   ۳. اگر فاکتور اعتباری باشد ⟹ `CREDIT_CLOSE` منفی (آوردهٔ اعتباری قطع می‌شود)
// بند ۲ و ۳ می‌توانند با هم رخ دهند: سرمایه‌گذاری که قسط یک خرید اعتباری را می‌دهد،
// هم‌زمان آوردهٔ نقدی خودش را باز و آوردهٔ اعتباری شرکا را می‌بندد.
//
// ⚠️ افزودهٔ ۱۴۰۵/۰۶/۱۵ — پرداخت روی فاکتور **پیش‌نویس** حالا مجاز است (تصمیم سعید،
// برای این‌که خرید نقدی همان‌روزه دیگر جفت CREDIT_OPEN/CREDIT_CLOSE هم‌تاریخ نسازد).
// ولی بند ۲ و ۳ بالا فقط وقتی فاکتور **CONFIRMED** است اجرا می‌شوند — نه سر پرداخت روی
// پیش‌نویس. پیش‌نویس قابل ویرایش یا حذف است؛ اگر همین‌جا CapitalMove ساخته شود، ابطال یا
// کم‌کردن مبلغ پیش‌نویس یک حرکت یتیم در دفتر سرمایه جا می‌گذارد که مانده را غلط می‌کند
// (تلهٔ ۱، lib/capital/credit-moves.ts). دفتر سرمایه برای پرداخت روی پیش‌نویس یک‌جا سر
// تأیید فاکتور می‌آید — `openCreditForInvoice` همان‌جا `CONTRIBUTION`ها را می‌سازد و
// `CREDIT_OPEN` را فقط برای مانده باز می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay, tehranDateRangeToUtc } from '@/lib/reports/date-range'
import { closeCreditForPayment } from '@/lib/capital/credit-moves'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import { toRial, sumRial } from '@/lib/money/decimal'
import type { Prisma } from '@prisma/bazaar-client'

import { formatMoney, resolveMoneyDisplay } from '@/lib/money/display'
const paymentOutCreateSchema = z
  .object({
    purchaseInvoiceId: z.string().trim().nullable().optional(),
    expenseDocId: z.string().trim().nullable().optional(),
    amount: z.number().int('مبلغ باید عدد صحیح باشد').min(1, 'مبلغ باید بزرگ‌تر از صفر باشد'),
    method: z.enum(['CASH', 'CARD_TRANSFER', 'CARD_READER']),
    paidAt: z.string().min(1, 'تاریخ پرداخت الزامی است'),
    /** null = از صندوق شرکت. پر = این شخص مستقیماً پرداخت کرده ⟹ آوردهٔ نقدی */
    paidByStakeholderId: z.string().trim().nullable().optional(),
    ref: z.string().trim().nullable().optional(),
    /** چهار رقم آخر کارت — چند بار کشیدن کارت روی یک فاکتور = چند ردیف PaymentOut */
    cardMask: z.string().trim().nullable().optional(),
    note: z.string().trim().nullable().optional(),
  })
  .refine((v) => Boolean(v.purchaseInvoiceId) !== Boolean(v.expenseDocId), {
    // پرداخت بی‌سند یعنی پولی که از صندوق رفته و به هیچ بدهی‌ای نمی‌خورد؛ در گزارش
    // تسویه گم می‌شود. دقیقاً یکی از دو سند مبدأ اجباری است.
    message: 'هر پرداخت باید دقیقاً بابت یک فاکتور خرید یا یک سند هزینه باشد',
  })

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const purchaseInvoiceId = sp.get('purchaseInvoiceId')?.trim() || undefined
  const expenseDocId = sp.get('expenseDocId')?.trim() || undefined
  const from = sp.get('from')
  const to = sp.get('to')

  const where = {
    organizationId,
    ...(purchaseInvoiceId ? { purchaseInvoiceId } : {}),
    ...(expenseDocId ? { expenseDocId } : {}),
    ...(from && to ? { paidAt: tehranDateRangeToUtc(from, to) } : {}),
  }

  const [items, total] = await Promise.all([
    db.paymentOut.findMany({
      where,
      include: {
        purchaseInvoice: { select: { id: true, number: true, total: true } },
        expenseDoc: { select: { id: true, title: true, amount: true } },
        paidByStakeholder: { select: { id: true, name: true } },
        createdBy: { select: { name: true } },
      },
      orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.paymentOut.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = paymentOutCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const paidAt = startOfTehranDay(new Date(data.paidAt))
  if (Number.isNaN(paidAt.getTime())) return jsonError('تاریخ پرداخت نامعتبر است', 422)

  const stakeholderId = data.paidByStakeholderId?.trim() || null

  // افزودهٔ ۱۴۰۵/۰۶/۱۵: بدون این چک، آوردهٔ نقدی (CONTRIBUTION) می‌توانست برای سازمانی
  // ساخته شود که ماژول سرمایه‌اش را اصلاً روشن نکرده — چون خودِ وجود Stakeholder چک
  // می‌شد نه فلگ featureCapital سازمان.
  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureCapital: true, displayTomanInsteadOfRial: true, tomanDisplayScope: true },
  })
  if (!organization) return jsonError('سازمان یافت نشد', 404)
  if (stakeholderId && !organization.featureCapital) {
    return jsonError('این سازمان ماژول سرمایه را فعال نکرده است — آوردهٔ نقدی امکان‌پذیر نیست', 422)
  }

  if (stakeholderId) {
    const stakeholder = await db.stakeholder.findFirst({
      where: { id: stakeholderId, organizationId },
      select: { id: true },
    })
    if (!stakeholder) return jsonError('ذی‌نفع یافت نشد', 404)
  }

  try {
    const created = await db.$transaction(async (tx) => {
      // ق۷ پک: دورهٔ بسته‌ای که `paidAt` داخلش می‌افتد این پرداخت را رد می‌کند — پیش
      // از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, paidAt)

      let purchaseInvoiceId: string | null = null
      // 'DRAFT' | 'CONFIRMED' | null (null = این پرداخت بابت سند هزینه است، نه فاکتور)
      let invoiceStatus: string | null = null

      if (data.purchaseInvoiceId) {
        // قفل ردیف فاکتور تا پایان تراکنش: بدون آن دو پرداخت هم‌زمان هر دو همان
        // «مجموع پرداختی قبلی» را می‌خوانند و با هم از مبلغ فاکتور رد می‌شوند. همین قفل
        // با قفلی که تأیید فاکتور می‌گیرد (purchase-invoices/[id]/confirm) سریالایز
        // می‌شود، پس یا این پرداخت زودتر می‌نشیند و تأیید آن را در محاسبهٔ مانده می‌بیند،
        // یا تأیید زودتر تمام می‌شود و این پرداخت از شاخهٔ CONFIRMED زیر عبور می‌کند.
        // کارت ۰۱c — `"total"` حالا `numeric(20,0)` است؛ آنچه واقعاً برمی‌گردد
        // `Prisma.Decimal` است، نه `number` — تایپ قدیمی دروغ می‌گفت و tsc راضی بود.
        // تبدیل به ریال همین یک‌جا، همان لحظهٔ خوانش.
        const rows = await tx.$queryRaw<{ id: string; total: Prisma.Decimal; status: string }[]>`
          SELECT "id", "total", "status"::text AS "status"
          FROM "PurchaseInvoice"
          WHERE "id" = ${data.purchaseInvoiceId} AND "organizationId" = ${organizationId}
          FOR UPDATE
        `
        const row = rows[0]
        if (!row) throw new Error('NOT_FOUND_INVOICE')
        if (row.status === 'CANCELLED') throw new Error('INVOICE_CANCELLED')
        const invoiceTotal = toRial(row.total)

        const paid = await tx.paymentOut.aggregate({
          where: { purchaseInvoiceId: row.id },
          _sum: { amount: true },
        })
        const alreadyPaid = sumRial(paid._sum.amount)
        if (alreadyPaid + data.amount > invoiceTotal) {
          throw new Error(`OVERPAY_INVOICE:${invoiceTotal - alreadyPaid}`)
        }

        purchaseInvoiceId = row.id
        invoiceStatus = row.status
      }

      if (data.expenseDocId) {
        const doc = await tx.expenseDoc.findFirst({
          where: { id: data.expenseDocId, organizationId },
          select: { id: true, amount: true },
        })
        if (!doc) throw new Error('NOT_FOUND_EXPENSE')
        const paid = await tx.paymentOut.aggregate({
          where: { expenseDocId: doc.id },
          _sum: { amount: true },
        })
        const alreadyPaid = sumRial(paid._sum.amount)
        if (alreadyPaid + data.amount > doc.amount) {
          throw new Error(`OVERPAY_EXPENSE:${doc.amount - alreadyPaid}`)
        }
      }

      const payment = await tx.paymentOut.create({
        data: {
          organizationId,
          purchaseInvoiceId: data.purchaseInvoiceId || null,
          expenseDocId: data.expenseDocId || null,
          amount: data.amount,
          method: data.method,
          paidAt,
          paidByStakeholderId: stakeholderId,
          ref: data.ref?.trim() || null,
          cardMask: data.cardMask?.trim() || null,
          note: data.note?.trim() || null,
          createdById: user.id,
        },
      })

      // 🔴 تلهٔ ۱ (lib/capital/credit-moves.ts): اگر این پرداخت بابت فاکتوری است که هنوز
      // DRAFT است، هیچ CapitalMove‌ای این‌جا ساخته نمی‌شود — نه CONTRIBUTION، نه
      // CREDIT_CLOSE. پیش‌نویس قابل ویرایش/حذف است؛ حرکت زودساخته با ابطال/کم‌شدن مبلغ
      // پیش‌نویس یتیم می‌ماند و مانده را غلط می‌کند. دفتر سرمایه برای این پرداخت‌ها یک‌جا
      // سر تأیید فاکتور می‌آید (`openCreditForInvoice`، صدا زده‌شده از
      // purchase-invoices/[id]/confirm). سند هزینه چنین مرحلهٔ میانی‌ای ندارد، پس
      // `invoiceStatus === null` (پرداخت بابت هزینه) همیشه از این شرط عبور می‌کند —
      // دقیقاً رفتار قبلی.
      const invoiceConfirmedOrNone = invoiceStatus === null || invoiceStatus === 'CONFIRMED'

      // آوردهٔ نقدی: پول از جیب این شخص رفته، نه از صندوق شرکت.
      // تاریخ = paidAt نه امروز (تلهٔ ۶-۵) — وزن زمانی سرمایه از همان روز شروع می‌شود.
      if (stakeholderId && invoiceConfirmedOrNone) {
        await tx.capitalMove.create({
          data: {
            organizationId,
            stakeholderId,
            kind: 'CONTRIBUTION',
            amount: data.amount,
            occurredAt: paidAt,
            purchaseInvoiceId: data.purchaseInvoiceId || null,
            paymentOutId: payment.id,
            createdById: user.id,
          },
        })
      }

      // تلهٔ ۶-۲: هر پرداخت بابت فاکتور خریدِ **تأییدشده**، آوردهٔ اعتباری شرکا را به همان
      // اندازه قطع می‌کند. بدون شرط «نوع فاکتور» — چون از اصلاح ۱۴۰۵/۰۶/۱۴ چنین نوعی
      // وجود ندارد. ⚠️ عمداً فقط برای فاکتور خرید، نه برای سند هزینه: قبض خدماتِ
      // پرداخت‌نشده آوردهٔ اعتباری تولید نمی‌کند (lib/capital/credit-moves.ts).
      // featureCapital هم اینجا چک می‌شود: سازمانی که ماژول سرمایه‌اش خاموش است هرگز
      // CREDIT_OPEN نداشته، پس این فراخوانی عملاً no-op است — ولی صریح‌نویسی آن، این
      // ثابت را همین‌جا هم مثل تأیید فاکتور مستند نگه می‌دارد.
      if (purchaseInvoiceId && invoiceStatus === 'CONFIRMED' && organization.featureCapital) {
        await closeCreditForPayment(tx, {
          organizationId,
          purchaseInvoiceId,
          paymentOutId: payment.id,
          amount: data.amount,
          paidAt,
          createdById: user.id,
        })
      }

      return payment
    })

    const full = await db.paymentOut.findUnique({
      where: { id: created.id },
      include: {
        purchaseInvoice: { select: { id: true, number: true, total: true } },
        expenseDoc: { select: { id: true, title: true, amount: true } },
        paidByStakeholder: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ success: true, data: full }, { status: 201 })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'پرداخت'), 409)
    }
    const message = (err as Error).message
    // خطای «بیش از مانده» عمداً خودِ عدد مانده را می‌گوید — «مبلغ زیاد است» بدون گفتن
    // چقدر، کاربر را وادار به حدس‌زدن می‌کند.
    const [code, remaining] = message.split(':')
    switch (code) {
      case 'NOT_FOUND_INVOICE':
        return jsonError('فاکتور خرید یافت نشد', 404)
      case 'INVOICE_CANCELLED':
        return jsonError('این فاکتور باطل شده است — پرداخت ممکن نیست', 409)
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
