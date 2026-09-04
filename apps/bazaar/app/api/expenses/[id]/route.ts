// فاز ۱۷ گام ۲ — خواندن و حذف سند هزینه.
//
// ویرایش مبلغ عمداً نیست: تغییر مبلغ یعنی سرشکن قبلی باید کامل برگردد و دوباره حساب
// شود، و اگر بین این دو، فاکتور هدف عوض شده باشد نتیجه قابل توضیح نیست. حذف + ثبت
// دوباره همان اثر را دارد و ردش در دفتر روشن است.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const doc = await db.expenseDoc.findFirst({
    where: { id, organizationId },
    include: {
      expenseCategory: { select: { id: true, name: true, kind: true } },
      supplier: { select: { id: true, name: true } },
      paymentsOut: {
        include: { paidByStakeholder: { select: { id: true, name: true } } },
        orderBy: { paidAt: 'asc' },
      },
      allocations: {
        include: {
          purchaseInvoiceItem: {
            select: {
              id: true,
              qty: true,
              netAmount: true,
              allocatedExpense: true,
              landedUnitCost: true,
              purchaseInvoice: { select: { id: true, number: true } },
              product: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  })
  if (!doc) return jsonError('سند هزینه یافت نشد', 404)

  return NextResponse.json({ success: true, data: doc })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const doc = await db.expenseDoc.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      allocations: { select: { purchaseInvoiceItemId: true } },
      _count: { select: { paymentsOut: true } },
    },
  })
  if (!doc) return jsonError('سند هزینه یافت نشد', 404)
  if (doc._count.paymentsOut > 0) {
    return jsonError('این هزینه پرداخت ثبت‌شده دارد — اول پرداخت‌ها را بررسی کنید', 409)
  }

  const affectedItemIds = doc.allocations.map((a) => a.purchaseInvoiceItemId)

  await db.$transaction(async (tx) => {
    // سرشکن‌ها با onDelete: Cascade می‌روند، ولی `landedUnitCost` یک ستون ذخیره‌شده است و
    // خودش برنمی‌گردد — بازمحاسبه باید در **همین** تراکنش باشد، وگرنه بین حذف و
    // بازمحاسبه، تمام‌شدهٔ کالاها یک هزینهٔ حذف‌شده را نشان می‌دهد.
    await tx.expenseDoc.delete({ where: { id } })
    await recomputeLandedCost(tx, affectedItemIds)
  })

  return NextResponse.json({ success: true })
}
