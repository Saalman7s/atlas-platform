// فاز ۱۷ گام ۱ (docs/bazaar/features/purchasing-costing-and-investors.md بند ۳-۱ و ۵-۱).
// الگوی GET/POST از app/api/invoices/route.ts گرفته شده — از جمله قفل شمارهٔ فاکتور.
//
// ⚠️ دسترسی: فاکتور خرید سند مالی است، نه عملیات صندوق. طبق تلهٔ ۶-۸ سند فقط
// ADMIN/SUPER_ADMIN — اپراتور صندوق نباید قیمت خرید و بدهی تأمین‌کننده را ببیند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import { computePurchaseItems } from '@/lib/purchasing/compute-items'
import { convertDisplayQty } from '@/lib/units/convert-request-qty'
import {
  EXPENSE_LINE_ERROR_MESSAGES,
  ExpenseLineError,
  replaceExpenseLines,
} from '@/lib/costing/expense-lines'
import { purchaseInvoiceCreateSchema, purchaseInvoiceStatusValues } from './validation'

const MAX_ATTEMPTS = 5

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
  const q = (sp.get('q') ?? '').trim()
  const supplierId = sp.get('supplierId')?.trim() || undefined
  const statusParam = sp.get('status')
  const status = statusParam && (purchaseInvoiceStatusValues as readonly string[]).includes(statusParam)
    ? (statusParam as (typeof purchaseInvoiceStatusValues)[number])
    : undefined
  // «مانده‌دار» یک وضعیت **مشتق** است، نه ستون: فاکتوری که Σ پرداخت‌هایش به مبلغش نرسیده.
  // فیلتر با یک زیرکوئری روی PaymentOut انجام می‌شود، نه با فیلد ذخیره‌شدهٔ وضعیت پرداخت
  // (تلهٔ «دو منبع حقیقت»).
  const onlyUnpaid = sp.get('unpaid') === '1'

  const where = {
    organizationId,
    ...(status ? { status } : {}),
    ...(supplierId ? { supplierId } : {}),
    // مانده > ۰ ⟺ هنوز کل مبلغ پرداخت نشده. Prisma راهی برای مقایسهٔ یک aggregate با یک
    // ستون ندارد، پس شرط با raw SQL روی زیرکوئری بیان می‌شود.
    ...(onlyUnpaid
      ? {
          id: {
            in: (
              await db.$queryRaw<{ id: string }[]>`
                SELECT pi."id"
                FROM "PurchaseInvoice" pi
                LEFT JOIN "PaymentOut" po ON po."purchaseInvoiceId" = pi."id"
                WHERE pi."organizationId" = ${organizationId} AND pi."status" = 'CONFIRMED'
                GROUP BY pi."id", pi."total"
                HAVING COALESCE(SUM(po."amount"), 0) < pi."total"
              `
            ).map((r) => r.id),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { number: { contains: q } },
            { supplierNumber: { contains: q, mode: 'insensitive' as const } },
            { supplier: { name: { contains: q, mode: 'insensitive' as const } } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.purchaseInvoice.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true } },
        items: { select: { id: true, qty: true, netAmount: true, productId: true } },
        // فهرست باید «مانده بدهی» را نشان دهد، وگرنه مدیر باید هر فاکتور را باز کند
        paymentsOut: { select: { id: true, amount: true, paidAt: true } },
        createdBy: { select: { name: true } },
      },
      orderBy: [{ invoiceDate: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.purchaseInvoice.count({ where }),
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

  // مرز چندمستأجری: organizationId همیشه از سشن، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = purchaseInvoiceCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const invoiceDate = startOfTehranDay(new Date(data.invoiceDate))
  if (Number.isNaN(invoiceDate.getTime())) return jsonError('تاریخ فاکتور نامعتبر است', 422)
  let dueDate: Date | null = null
  if (data.dueDate) {
    dueDate = startOfTehranDay(new Date(data.dueDate))
    if (Number.isNaN(dueDate.getTime())) return jsonError('تاریخ سررسید نامعتبر است', 422)
  }

  const supplier = await db.supplier.findFirst({
    where: { id: data.supplierId, organizationId },
    select: { id: true },
  })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  const productIds = Array.from(new Set(data.items.map((i) => i.productId)))
  const products = await db.product.findMany({
    where: { id: { in: productIds }, organizationId },
    select: { id: true, name: true, unitCode: true },
  })
  if (products.length !== productIds.length) return jsonError('یکی از کالاها یافت نشد', 404)
  const productById = new Map(products.map((p) => [p.id, p]))

  // فیچر «واحد واقعی اندازه‌گیری»: مقدار نمایشیِ هر قلم (اعشاری، به واحد خودِ محصول)
  // به مقدار پایهٔ صحیح تبدیل می‌شود، پیش از هر محاسبهٔ مالی.
  const convertedItems: Array<{ productId: string; qty: number; factor: number; unitPrice: number; discountAmount?: number }> = []
  for (const item of data.items) {
    const product = productById.get(item.productId)!
    const converted = convertDisplayQty(item.qty, product.unitCode)
    if (!converted.ok) return jsonError(`کالای «${product.name}»: ${converted.error}`, 422)
    convertedItems.push({
      productId: item.productId,
      qty: converted.qtyBase,
      factor: converted.factor,
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount,
    })
  }

  const computed = computePurchaseItems(convertedItems, data.discount ?? 0)
  if ('error' in computed) return jsonError(computed.error, 422)

  let lastConflict: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const invoice = await db.$transaction(async (tx) => {
        // تلهٔ ۶-۷ سند — «بیشینه + ۱» بدون قفل، بار چهارم در همین پروژه. کلید قفل عمداً
        // با کلید فاکتور فروش (`hashtext(organizationId)`) فرق دارد: ثبت خرید و فروش
        // نباید همدیگر را سریالایز کنند، شمارنده‌هایشان جدا است.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`purchase:${organizationId}`}))`

        const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
          SELECT MAX(CAST("number" AS BIGINT)) AS max
          FROM "PurchaseInvoice"
          WHERE "organizationId" = ${organizationId}
            AND "number" ~ '^[0-9]+$'
        `
        const number = String(Number(rows[0]?.max ?? 0) + 1)

        const created = await tx.purchaseInvoice.create({
          data: {
            organizationId,
            supplierId: data.supplierId,
            number,
            supplierNumber: data.supplierNumber?.trim() || null,
            invoiceDate,
            dueDate,
            subtotal: computed.subtotal,
            discount: computed.discount,
            total: computed.total,
            status: 'DRAFT',
            note: data.note?.trim() || null,
            createdById: user.id,
            items: { create: computed.items },
          },
          select: { id: true },
        })

        // فاز ۱۷ گام ۳ بخش الف — ردیف‌های هزینهٔ روی خودِ فاکتور، **در همان تراکنش**.
        // اگر جدا بود، یک خطای وسط کار یعنی فاکتوری با اقلام ولی بدون هزینهٔ حملی که
        // کاربر وارد کرده بود؛ و چون `landedUnitCost` ستون ذخیره‌شده است، آن کسری تا
        // ابد در بهای تمام‌شده می‌ماند.
        //
        // ⚠️ عمداً **بعد از** ساخت اقلام: سرشکن به نسبت `netAmount` آن‌ها انجام می‌شود.
        if (data.expenseLines?.length) {
          await replaceExpenseLines(tx, {
            organizationId,
            source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: created.id },
            lines: data.expenseLines,
            occurredAt: invoiceDate, // تلهٔ ۶-۵: تاریخ رویداد، نه تاریخ ثبت
            createdById: user.id,
            supplierId: data.supplierId,
          })
        }

        return tx.purchaseInvoice.findUniqueOrThrow({
          where: { id: created.id },
          include: {
            items: true,
            supplier: { select: { id: true, name: true } },
            expenseLines: {
              include: { expenseCategory: { select: { id: true, name: true } } },
              orderBy: { id: 'asc' },
            },
          },
        })
      })

      return NextResponse.json({ success: true, data: invoice }, { status: 201 })
    } catch (err) {
      if (err instanceof ExpenseLineError) {
        return jsonError(EXPENSE_LINE_ERROR_MESSAGES[err.message] ?? 'ردیف هزینه نامعتبر است', 422)
      }
      const code = (err as { code?: string }).code
      if (code === 'P2002') {
        lastConflict = err
        continue
      }
      throw err
    }
  }

  console.error('purchase invoice number conflict after retries', lastConflict)
  return jsonError('ثبت فاکتور خرید به‌دلیل هم‌زمانی ناموفق بود — دوباره تلاش کنید', 409)
}
