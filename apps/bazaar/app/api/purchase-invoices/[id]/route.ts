// فاز ۱۷ گام ۱ — خواندن/ویرایش/حذف یک فاکتور خرید.
//
// ⚠️ فقط فاکتور DRAFT قابل ویرایش یا حذف است. بعد از تأیید، فاکتور روی موجودی
// (`StockMove`) و احتمالاً روی دفتر سرمایه (`CREDIT_OPEN`) اثر گذاشته و ویرایشش یعنی
// دستکاری خاموش دو دفتر دیگر. ابطال فاکتور تأییدشده جریان جداگانه‌ای است و در این گام
// ساخته نشده (بخش «وضعیت پیاده‌سازی» سند).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import { computePurchaseItems } from '@/lib/purchasing/compute-items'
import { purchaseInvoiceUpdateSchema } from '../validation'

async function loadInvoice(id: string, organizationId: string) {
  return db.purchaseInvoice.findFirst({
    where: { id, organizationId },
    include: {
      supplier: { select: { id: true, name: true } },
      items: {
        include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
        orderBy: { id: 'asc' },
      },
      paymentsOut: {
        include: { paidByStakeholder: { select: { id: true, name: true } } },
        orderBy: { paidAt: 'asc' },
      },
      capitalMoves: {
        include: { stakeholder: { select: { id: true, name: true } } },
        orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
      },
      createdBy: { select: { name: true } },
    },
  })
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const invoice = await loadInvoice(id, organizationId)
  if (!invoice) return jsonError('فاکتور خرید یافت نشد', 404)

  return NextResponse.json({ success: true, data: invoice })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.purchaseInvoice.findFirst({
    where: { id, organizationId },
    select: { id: true, status: true, discount: true },
  })
  if (!existing) return jsonError('فاکتور خرید یافت نشد', 404)
  if (existing.status !== 'DRAFT') {
    return jsonError('فقط فاکتور پیش‌نویس قابل ویرایش است', 409)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = purchaseInvoiceUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if (data.supplierId) {
    const supplier = await db.supplier.findFirst({
      where: { id: data.supplierId, organizationId },
      select: { id: true },
    })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)
  }

  let invoiceDate: Date | undefined
  if (data.invoiceDate) {
    invoiceDate = startOfTehranDay(new Date(data.invoiceDate))
    if (Number.isNaN(invoiceDate.getTime())) return jsonError('تاریخ فاکتور نامعتبر است', 422)
  }

  // مهلت تسویهٔ مانده — برای هر فاکتوری معنا دارد، پس به هیچ «نوع»ی مشروط نیست.
  let dueDate: Date | null | undefined
  if (data.dueDate !== undefined) {
    if (data.dueDate === null || data.dueDate === '') {
      dueDate = null
    } else {
      dueDate = startOfTehranDay(new Date(data.dueDate))
      if (Number.isNaN(dueDate.getTime())) return jsonError('تاریخ سررسید نامعتبر است', 422)
    }
  }

  let totals: { subtotal: number; discount: number; total: number } | undefined
  let itemRows: ReturnType<typeof computePurchaseItems> | undefined
  if (data.items) {
    const productIds = Array.from(new Set(data.items.map((i) => i.productId)))
    const products = await db.product.findMany({
      where: { id: { in: productIds }, organizationId },
      select: { id: true },
    })
    if (products.length !== productIds.length) return jsonError('یکی از کالاها یافت نشد', 404)

    itemRows = computePurchaseItems(data.items, data.discount ?? existing.discount)
    if ('error' in itemRows) return jsonError(itemRows.error, 422)
    totals = { subtotal: itemRows.subtotal, discount: itemRows.discount, total: itemRows.total }
  } else if (data.discount !== undefined) {
    // تخفیف کل بدون فرستادن اقلام قابل اعمال نیست: سرشکن تخفیف روی اقلام انجام می‌شود و
    // بدون آن‌ها ناوردای `total === Σ netAmount` می‌شکند (lib/purchasing/compute-items.ts)
    return jsonError('برای تغییر تخفیف، اقلام فاکتور هم باید ارسال شوند', 422)
  }

  const computedItems = itemRows && !('error' in itemRows) ? itemRows.items : undefined

  await db.$transaction(async (tx) => {
    if (computedItems) {
      await tx.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoiceId: id } })
    }
    await tx.purchaseInvoice.update({
      where: { id },
      data: {
        ...(data.supplierId ? { supplierId: data.supplierId } : {}),
        ...(data.supplierNumber !== undefined
          ? { supplierNumber: data.supplierNumber?.trim() || null }
          : {}),
        ...(invoiceDate ? { invoiceDate } : {}),
        ...(dueDate !== undefined ? { dueDate } : {}),
        ...(data.note !== undefined ? { note: data.note?.trim() || null } : {}),
        ...(totals ?? {}),
        ...(computedItems ? { items: { create: computedItems } } : {}),
      },
    })
  })

  const invoice = await loadInvoice(id, organizationId)
  return NextResponse.json({ success: true, data: invoice })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.purchaseInvoice.findFirst({
    where: { id, organizationId },
    select: { id: true, status: true },
  })
  if (!existing) return jsonError('فاکتور خرید یافت نشد', 404)
  if (existing.status !== 'DRAFT') {
    return jsonError('فقط فاکتور پیش‌نویس قابل حذف است', 409)
  }

  // اقلام با onDelete: Cascade می‌روند. فاکتور DRAFT هنوز هیچ StockMove و CapitalMove
  // نساخته، پس حذف واقعی است نه ابطال — دقیقاً مثل «لغو پیش‌فاکتور» سمت فروش.
  await db.purchaseInvoice.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
