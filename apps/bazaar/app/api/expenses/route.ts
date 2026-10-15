// فاز ۱۷ گام ۲ (سند بند ۳-۲، ۴-۱ و ۵-۳): سند هزینه + سرشکن روی بهای تمام‌شده.
//
// دو رفتار کاملاً متفاوت، که هر دو از `kind` **دستهٔ** هزینه می‌آیند:
//   PRODUCT_COST ⟹ به نسبت `netAmount` روی اقلام فاکتور(های) هدف سرشکن می‌شود و
//                  `allocatedExpense` و `landedUnitCost` آن‌ها را بالا می‌برد
//   PERIOD_COST  ⟹ هیچ سرشکنی. فقط در بستن دوره (گام ۵) جمع می‌شود
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay, tehranDateRangeToUtc } from '@/lib/reports/date-range'
import { splitProportional } from '@/lib/money/allocate'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'

const createSchema = z.object({
  expenseCategoryId: z.string().min(1, 'دستهٔ هزینه الزامی است'),
  title: z.string().trim().min(1, 'عنوان هزینه الزامی است'),
  amount: z.number().int('مبلغ باید عدد صحیح باشد').min(1, 'مبلغ باید بزرگ‌تر از صفر باشد'),
  occurredAt: z.string().min(1, 'تاریخ هزینه الزامی است'),
  supplierId: z.string().trim().nullable().optional(),
  note: z.string().trim().nullable().optional(),
  /** فقط برای دستهٔ PRODUCT_COST — فاکتور(های) خریدی که این هزینه رویشان سرشکن می‌شود */
  targetPurchaseInvoiceIds: z.array(z.string().min(1)).optional(),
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
  const q = (sp.get('q') ?? '').trim()
  const kindParam = sp.get('kind')
  const kind =
    kindParam === 'PRODUCT_COST' || kindParam === 'PERIOD_COST'
      ? (kindParam as 'PRODUCT_COST' | 'PERIOD_COST')
      : undefined
  const expenseCategoryId = sp.get('expenseCategoryId')?.trim() || undefined
  const from = sp.get('from')
  const to = sp.get('to')

  const where = {
    organizationId,
    ...(expenseCategoryId ? { expenseCategoryId } : {}),
    ...(kind ? { expenseCategory: { kind } } : {}),
    ...(from && to ? { occurredAt: tehranDateRangeToUtc(from, to) } : {}),
    ...(q ? { title: { contains: q, mode: 'insensitive' as const } } : {}),
  }

  const [items, total] = await Promise.all([
    db.expenseDoc.findMany({
      where,
      include: {
        expenseCategory: { select: { id: true, name: true, kind: true } },
        supplier: { select: { id: true, name: true } },
        paymentsOut: { select: { id: true, amount: true } },
        createdBy: { select: { name: true } },
        _count: { select: { allocations: true } },
        // فاز ۱۷ گام ۳: ردیف‌های هزینهٔ روی سند هم `ExpenseDoc`‌اند و باید در همین فهرست
        // دیده شوند — همان ناوردای «دقیقاً یک بار شمرده می‌شوند». ولی باید **برچسب
        // مبدأ** بخورند وگرنه مدیر نمی‌فهمد چرا یک «حمل و نقل» که خودش ثبت نکرده این‌جاست.
        sourcePurchaseInvoice: { select: { id: true, number: true } },
        sourceProductionOrder: {
          select: { id: true, outputProduct: { select: { name: true } } },
        },
      },
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.expenseDoc.count({ where }),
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

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const occurredAt = startOfTehranDay(new Date(data.occurredAt))
  if (Number.isNaN(occurredAt.getTime())) return jsonError('تاریخ هزینه نامعتبر است', 422)

  const category = await db.expenseCategory.findFirst({
    where: { id: data.expenseCategoryId, organizationId },
    select: { id: true, kind: true, isActive: true },
  })
  if (!category) return jsonError('دستهٔ هزینه یافت نشد', 404)
  if (!category.isActive) return jsonError('این دستهٔ هزینه غیرفعال است', 422)

  const supplierId = data.supplierId?.trim() || null
  if (supplierId) {
    const supplier = await db.supplier.findFirst({
      where: { id: supplierId, organizationId },
      select: { id: true },
    })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)
  }

  const targets = Array.from(new Set(data.targetPurchaseInvoiceIds ?? []))

  if (category.kind === 'PERIOD_COST' && targets.length > 0) {
    // خطا، نه نادیده‌گرفتن بی‌صدا: کاربری که فاکتور هدف انتخاب کرده انتظار دارد
    // تمام‌شده بالا برود؛ اگر ساکت رد شود، فکر می‌کند سرشکن انجام شده.
    return jsonError('هزینهٔ دورهٔ مالی روی فاکتور خرید سرشکن نمی‌شود — دستهٔ «هزینهٔ محصول» انتخاب کنید', 422)
  }
  if (category.kind === 'PRODUCT_COST' && targets.length === 0) {
    return jsonError('برای هزینهٔ محصول باید حداقل یک فاکتور خرید هدف انتخاب شود', 422)
  }

  try {
    const doc = await db.$transaction(async (tx) => {
      // ق۷ پک: دورهٔ بسته‌ای که `occurredAt` خودِ این سند داخلش می‌افتد، ثبتش را رد
      // می‌کند — پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, occurredAt)

      const created = await tx.expenseDoc.create({
        data: {
          organizationId,
          expenseCategoryId: category.id,
          title: data.title,
          amount: data.amount,
          occurredAt,
          supplierId,
          note: data.note?.trim() || null,
          createdById: user.id,
        },
      })

      if (category.kind === 'PRODUCT_COST') {
        const invoices = await tx.purchaseInvoice.findMany({
          where: { id: { in: targets }, organizationId },
          select: { id: true, status: true, confirmedAt: true },
        })
        if (invoices.length !== targets.length) throw new Error('TARGET_NOT_FOUND')
        // ⚠️ فقط فاکتور تأییدشده: اقلام یک فاکتور DRAFT هنوز می‌توانند عوض شوند و آن‌وقت
        // سرشکن ثبت‌شده به قلمی اشاره می‌کند که دیگر وجود ندارد (یا مبلغش عوض شده).
        if (invoices.some((inv) => inv.status !== 'CONFIRMED')) throw new Error('TARGET_NOT_CONFIRMED')

        // 🔴 نشت ق۷: هزینه‌ای که خودش در دورهٔ باز ثبت می‌شود ولی روی فاکتوری سرشکن
        // می‌شود که در دورهٔ **بسته**ای تأیید شده، `allocatedExpense` همان فاکتور را
        // در یک دورهٔ منتشرشده بالا می‌برد بدون این‌که هیچ عدد منتشرشده‌ای تکان بخورد.
        // این چک را خودِ سند هم نمی‌خواست — همان چکی است که واقعاً پول را گم نمی‌کند.
        for (const inv of invoices) {
          await assertPeriodOpen(tx, organizationId, inv.confirmedAt!)
        }

        // ترتیب قطعی (id) — باقی‌ماندهٔ گرد کردن به بزرگ‌ترین سهم می‌رود و در تساوی به
        // اولین اندیس؛ بدون ترتیب ثابت، دو اجرای یکسان می‌توانستند فرق کنند.
        const items = await tx.purchaseInvoiceItem.findMany({
          where: { purchaseInvoiceId: { in: targets } },
          select: { id: true, netAmount: true },
          orderBy: { id: 'asc' },
        })
        if (items.length === 0) throw new Error('TARGET_NO_ITEMS')

        const base = items.reduce((sum, item) => sum + item.netAmount, 0)
        if (base <= 0) throw new Error('TARGET_ZERO_BASE')

        // سند بند ۲ و ۶-۳: به نسبت netAmount، با باقی‌مانده به بزرگ‌ترین قلم، تا
        // Σ ExpenseAllocation.amount **دقیقاً** برابر مبلغ هزینه باشد.
        const shares = splitProportional(data.amount, items.map((i) => i.netAmount))

        await tx.expenseAllocation.createMany({
          data: items.map((item, i) => ({
            expenseDocId: created.id,
            purchaseInvoiceItemId: item.id,
            amount: shares[i]!,
          })),
        })

        await recomputeLandedCost(tx, items.map((i) => i.id))
      }

      return created
    })

    const full = await db.expenseDoc.findUnique({
      where: { id: doc.id },
      include: {
        expenseCategory: { select: { id: true, name: true, kind: true } },
        supplier: { select: { id: true, name: true } },
        allocations: {
          include: {
            purchaseInvoiceItem: {
              select: {
                id: true,
                purchaseInvoiceId: true,
                netAmount: true,
                allocatedExpense: true,
                landedUnitCost: true,
                product: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    })

    return NextResponse.json({ success: true, data: full }, { status: 201 })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'هزینه'), 409)
    }
    switch ((err as Error).message) {
      case 'TARGET_NOT_FOUND':
        return jsonError('یکی از فاکتورهای خرید هدف یافت نشد', 404)
      case 'TARGET_NOT_CONFIRMED':
        return jsonError('هزینه فقط روی فاکتور خرید **تأییدشده** سرشکن می‌شود', 422)
      case 'TARGET_NO_ITEMS':
        return jsonError('فاکتور(های) هدف هیچ قلمی ندارند', 422)
      case 'TARGET_ZERO_BASE':
        return jsonError('مبلغ خالص اقلام هدف صفر است و سرشکن به نسبت ممکن نیست', 422)
      default:
        throw err
    }
  }
}
