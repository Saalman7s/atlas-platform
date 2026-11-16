// فاز ۵ — مرجوعی. الگو: apps/bazaar/app/api/invoices/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'
import { releaseSponsorSplit } from '@/lib/sponsor/apply-split'
import { computeReturnSplit } from '@/lib/returns/compute-return-split'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'

const returnItemSchema = z.object({
  invoiceItemId: z.string().min(1),
  qty: z.int().positive(),
})

const returnCreateSchema = z.object({
  invoiceId: z.string().min(1),
  reason: z.string().optional(),
  items: z.array(returnItemSchema).min(1),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: دیدن فهرست مرجوعی برای اپراتور هم باز شد — طبق جدول فاز ۶
  // (docs/bazaar/features/users-and-permissions.md)، «ابطال فاکتور» جدا مانده و همچنان
  // فقط‌مدیر است (DELETE /api/invoices/[id])
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const invoiceId = sp.get('invoiceId') ?? undefined

  const where = { organizationId, ...(invoiceId ? { invoiceId } : {}) }

  const [items, total] = await Promise.all([
    db.salesReturn.findMany({
      where,
      include: { items: true, invoice: { select: { number: true, customerName: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.salesReturn.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  // ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: ثبت مرجوعی برای اپراتور هم باز شد
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = returnCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // فاکتور اصلی باید CONFIRMED و متعلق به همین سازمان باشد
  // کارت ۲۱: batch.kind لازم است تا سریال از پارتی تمیز داده شود (Q28=الف)
  const invoice = await db.invoice.findFirst({
    where: { id: data.invoiceId, organizationId },
    include: { items: { include: { batch: { select: { kind: true } } } } },
  })
  if (!invoice) return jsonError('فاکتور یافت نشد', 404)
  if (invoice.status !== 'CONFIRMED') return jsonError('فقط از فاکتور تأییدشده می‌توان مرجوعی زد', 409)

  // اقلام درخواستی را تطبیق بده
  const invoiceItemMap = new Map(invoice.items.map((i) => [i.id, i]))
  for (const ri of data.items) {
    const invoiceItem = invoiceItemMap.get(ri.invoiceItemId)
    if (!invoiceItem) {
      return jsonError(`قلم ${ri.invoiceItemId} در این فاکتور وجود ندارد`, 422)
    }
  }

  // مرجوعی‌های تأییدشدهٔ قبلی همین فاکتور — برای سقف تعداد و محاسبهٔ سهم
  const prevReturns = await db.salesReturn.findMany({
    where: { invoiceId: invoice.id, status: 'CONFIRMED' },
    include: { items: true },
  })

  // تجمیع تعداد برگشتی قبلی به‌ازای هر invoiceItemId
  const returnedQtyMap = new Map<string, number>()
  for (const ret of prevReturns) {
    for (const ri of ret.items) {
      returnedQtyMap.set(ri.invoiceItemId, (returnedQtyMap.get(ri.invoiceItemId) ?? 0) + ri.qty)
    }
  }

  // بررسی سقف تعداد
  for (const ri of data.items) {
    const invoiceItem = invoiceItemMap.get(ri.invoiceItemId)!
    const alreadyReturned = returnedQtyMap.get(ri.invoiceItemId) ?? 0
    const available = invoiceItem.qty - alreadyReturned
    if (ri.qty > available) {
      return jsonError(
        `تعداد برگشتی (${ri.qty}) برای قلم «${invoiceItem.productName}» بیشتر از موجودی قابل‌برگشت (${available}) است`,
        422,
      )
    }
    // کارت ۲۱ (Q28=الف): «سریال یک پارتی با مقدار یک است» — در مرجوعی هم همین ناوردا
    // برقرار است؛ بیش از ۱ واحد از یک قلم سریال برگشت‌دادنی نیست. این چک مستقل از
    // بررسی سقف بالا است تا پیام خطا دقیق‌تر باشد.
    if (invoiceItem.batch?.kind === 'SERIAL' && ri.qty > 1) {
      return jsonError(
        `قلم «${invoiceItem.productName}» سریال است و فقط یک واحد می‌توان برگرداند`,
        422,
      )
    }
  }

  // ساخت اقلام برگشتی با اسنپ‌شات از قلم فاکتور اصلی — پیوست ۱ بند ۱-۲: تخفیف این ردیف
  // هم به همان نسبت qty از discountAmount قلم اصلی سهم می‌گیرد (نه سرشکن‌سازی سطح‌فاکتور)
  const returnItems = data.items.map((ri) => {
    const inv = invoiceItemMap.get(ri.invoiceItemId)!
    return {
      invoiceItemId: ri.invoiceItemId,
      productId: inv.productId,
      qty: ri.qty,
      unitPrice: inv.unitPrice,
      lineTotal: inv.unitPrice * ri.qty,
      discountAmount: Math.round((inv.discountAmount * ri.qty) / inv.qty),
      // کارت ۲۴c: اسنپ‌شات مستقیم قلم اصلی — null یعنی کالای بی‌تأمین‌کننده (کالای خود
      // فروشگاه، کارت ۲۴b) و null همین‌جا هم می‌ماند؛ در تسویهٔ هیچ تأمین‌کننده‌ای شمرده نمی‌شود.
      supplierId: inv.supplierId,
      purchaseUnitCost: inv.purchaseUnitCost,
      // کارت ۲۱ (Q32=الف, Q37=الف): پارتی اصلی — خودکار، نه قابل‌انتخاب.
      // null یعنی فروش قبل از فاز ۲۷ یا فروش با کلید خاموش — این null همین‌جا هم
      // می‌ماند و هیچ به‌روزرسانی پارتی انجام نمی‌شود (Q37=الف). این حالت *خطا نیست*؛
      // برگشت عادی صورت می‌گیرد، فقط بدون بُعد پارتی.
      batchId: inv.batchId ?? null,
      // 🔴 کارت ۲۸ categoryIdAtSale را اینجا پر می‌کند — عمداً دست نمی‌زنیم.
    }
  })

  // آیا این مرجوعی تمام موجودی فاکتور را تخلیه می‌کند؟
  const allItemsExhausted = invoice.items.every((invItem) => {
    const alreadyRet = returnedQtyMap.get(invItem.id) ?? 0
    const thisRet = data.items.find((ri) => ri.invoiceItemId === invItem.id)?.qty ?? 0
    return alreadyRet + thisRet >= invItem.qty
  })

  // مجموع سهم‌های مرجوعی‌های قبلی
  const prevTotals = {
    refundCustomer: prevReturns.reduce((s, r) => s + r.refundCustomer, 0),
    refundSponsor: prevReturns.reduce((s, r) => s + r.refundSponsor, 0),
    reversedDiscount: prevReturns.reduce((s, r) => s + r.reversedDiscount, 0),
    eligibleAmount: prevReturns.reduce((s, r) => s + r.eligibleAmount, 0),
  }

  const split = computeReturnSplit(
    returnItems,
    {
      total: invoice.total,
      customerAmount: invoice.customerAmount,
      sponsorAmount: invoice.sponsorAmount,
      discountAmount: invoice.discountAmount,
      eligibleAmount: invoice.eligibleAmount,
    },
    prevTotals,
    allItemsExhausted,
  )

  const MAX_ATTEMPTS = 5
  let lastConflict: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const result = await db.$transaction(async (tx) => {
        // همان قفل سازمانی — شمارهٔ برگشتی سریالایز شود
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`return:${organizationId}`}))`

        const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
          SELECT MAX(CAST("number" AS BIGINT)) AS max
          FROM "SalesReturn"
          WHERE "organizationId" = ${organizationId}
            AND "number" ~ '^[0-9]+$'
        `
        const number = String(Number(rows[0]?.max ?? 0) + 1)

        // آزادسازی سقف شرکت پشتیبان — پنجمین نمونهٔ تلهٔ هم‌زمانی (فاز ۵ بند ۳-۲):
        // داخل همین تراکنش و پشت همان advisory lock روی (exhibitionId, nationalId)
        if (invoice.beneficiaryId && invoice.exhibitionId && split.eligibleAmount > 0) {
          const beneficiary = await tx.sponsorBeneficiary.findUnique({
            where: { id: invoice.beneficiaryId },
          })
          if (beneficiary) {
            await releaseSponsorSplit(tx, {
              organizationId,
              exhibitionId: invoice.exhibitionId,
              nationalId: beneficiary.nationalId,
              beneficiaryId: invoice.beneficiaryId,
              eligibleAmount: split.eligibleAmount,
            })
          }
        }

        const created = await tx.salesReturn.create({
          data: {
            organizationId,
            number,
            invoiceId: invoice.id,
            status: 'CONFIRMED',
            reason: data.reason ?? null,
            refundCustomer: split.refundCustomer,
            refundSponsor: split.refundSponsor,
            reversedDiscount: split.reversedDiscount,
            eligibleAmount: split.eligibleAmount,
            totalAmount: split.totalAmount,
            createdById: user.id,
            confirmedAt: new Date(),
            items: { create: returnItems },
          },
          include: { items: true },
        })

        // فاز ۱۰ بند ۳: مرجوعی موجودی را زیاد می‌کند — قیمت خرید اسنپ‌شات همان قلم به‌عنوان
        // unitCost ثبت می‌شود (ورودی است، مثل خرید).
        // کارت ۲۱ (Q32=الف): batchId — اگر قلم اصلی پارتی داشت، برگشت به همان پارتی
        // می‌رود؛ اگر null بود (Q37=الف)، applyStockMove بدون بُعد پارتی اجرا می‌شود.
        // 🔴 پارتی منقضی پذیرفته می‌شود — کالا در انبار هست، Q31 اعتبارسنجی انقضا را
        // فقط به صندوق فروش و فاکتور خرید محدود کرده و این مسیر شامل آن نمی‌شود.
        for (const ri of created.items) {
          await applyStockMove(tx, {
            organizationId,
            productId: ri.productId,
            type: 'RETURN',
            qty: ri.qty,
            unitCost: ri.purchaseUnitCost,
            salesReturnId: created.id,
            batchId: ri.batchId ?? null,
            createdById: user.id,
          })
        }

        return created
      })

      return NextResponse.json({ success: true, data: result }, { status: 201 })
    } catch (error: any) {
      if (error.code === 'P2002') { lastConflict = error; continue }
      throw error
    }
  }

  console.error('[returns] شمارهٔ یکتا پس از %d تلاش تولید نشد', MAX_ATTEMPTS, lastConflict)
  return jsonError('ثبت مرجوعی به‌دلیل تراکم هم‌زمان ناموفق بود، دوباره تلاش کنید', 409)
}
