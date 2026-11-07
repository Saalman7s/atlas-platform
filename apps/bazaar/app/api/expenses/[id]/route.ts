// فاز ۱۷ گام ۲ — خواندن و حذف سند هزینه.
//
// ویرایش مبلغ عمداً نیست: تغییر مبلغ یعنی سرشکن قبلی باید کامل برگردد و دوباره حساب
// شود، و اگر بین این دو، فاکتور هدف عوض شده باشد نتیجه قابل توضیح نیست. حذف + ثبت
// دوباره همان اثر را دارد و ردش در دفتر روشن است.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'
import { recomputeProductionCost } from '@/lib/production/recompute-production-cost'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'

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
          // فاز ۱۷ گام ۳: هدف سرشکن می‌تواند یک سند تولید هم باشد
          productionOrder: {
            select: {
              id: true,
              outputQty: true,
              totalCost: true,
              outputUnitCost: true,
              outputProduct: { select: { id: true, name: true } },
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
      occurredAt: true,
      allocations: { select: { purchaseInvoiceItemId: true, productionOrderId: true } },
      _count: { select: { paymentsOut: true } },
      // فاز ۱۷ گام ۳: ردیف هزینهٔ «متعلق به سند» از همین‌جا هم قابل حذف است، ولی
      // مالکش باید بداند — وگرنه فرم آن سند ردیفی را نشان می‌داد که دیگر وجود ندارد.
      sourcePurchaseInvoiceId: true,
      sourceProductionOrderId: true,
      // فاز ۲۱: سندی که توسط ماژول استهلاک یا واگذاری دارایی ثابت ساخته شده
      // حتماً یکی از این دو شناسه را دارد و از این مسیر قابل حذف نیست.
      depreciationRunId: true,
      assetDisposalId: true,
    },
  })
  if (!doc) return jsonError('سند هزینه یافت نشد', 404)
  if (doc._count.paymentsOut > 0) {
    return jsonError('این هزینه پرداخت ثبت‌شده دارد — اول پرداخت‌ها را بررسی کنید', 409)
  }
  // ⚠️ ردیف هزینهٔ «متعلق به سند» فقط از روی خودِ آن سند ویرایش/حذف می‌شود. حذفش از
  // این‌جا از نظر داده بی‌خطر بود (Cascade + بازمحاسبه در همین تراکنش)، ولی از نظر
  // کاربر گیج‌کننده است: فرم فاکتور/تولید کل مجموعهٔ ردیف‌ها را **جایگزین** می‌کند، پس
  // ردیفی که این‌جا حذف شود سر اولین ویرایش آن سند دوباره پیدا می‌شد یا برعکس، و کاربر
  // نمی‌فهمید کدام عدد برنده است. یک نقطهٔ ویرایش، نه دو تا.
  if (doc.sourcePurchaseInvoiceId) {
    return jsonError(
      'این یک ردیف هزینهٔ روی فاکتور خرید است — از صفحهٔ همان فاکتور ویرایش یا حذفش کنید',
      409,
    )
  }
  if (doc.sourceProductionOrderId) {
    return jsonError(
      'این یک ردیف هزینهٔ روی سند تولید است — از صفحهٔ همان سند تولید ویرایش یا حذفش کنید',
      409,
    )
  }
  // فاز ۲۱ ق۵: سندی که ماژول استهلاک یا واگذاری دارایی ثابت ساخته باید از همان
  // ماژول حذف شود — یعنی دویدن مجدد یا حذف **اجرا** است، نه حذف سند مستقیم.
  // این بررسی پیش از assertPeriodOpen است تا سندِ سیستمی داخل دورهٔ باز هم رد شود.
  if (doc.depreciationRunId || doc.assetDisposalId) {
    return jsonError(
      'این سند توسط ماژول استهلاک یا واگذاری دارایی ثابت ساخته شده — برای تغییر آن از همان ماژول اقدام کنید',
      409,
    )
  }

  // فاز ۱۹ کارت ۰۸b: سندی که مدول ضایعات انبار ساخته (پیونددار از InventoryDiscrepancy)
  // باید از همان مدول حذف شود — اصلاح آن از دفتر مغایرت است.
  const wasteDiscrepancy = await db.inventoryDiscrepancy.findFirst({
    where: { expenseDocId: doc.id, organizationId },
    select: { id: true },
  })
  if (wasteDiscrepancy) {
    return jsonError(
      'این سند از دفتر مغایرت انبار ساخته شده — برای حذف آن از همان دفتر اقدام کنید',
      409,
    )
  }

  // ⚠️ فاز ۱۷ گام ۳: `purchaseInvoiceItemId` حالا nullable است (هدف می‌تواند سند تولید
  // باشد)، پس فیلتر کردن null اجباری است — بدون آن `recomputeLandedCost` روی یک شناسهٔ
  // null کوئری می‌زد و بی‌صدا هیچ قلمی را بازمحاسبه نمی‌کرد.
  const affectedItemIds = doc.allocations
    .map((a) => a.purchaseInvoiceItemId)
    .filter((v): v is string => v !== null)
  const affectedProductionOrderIds = [
    ...new Set(
      doc.allocations
        .map((a) => a.productionOrderId)
        .filter((v): v is string => v !== null),
    ),
  ]

  try {
    await db.$transaction(async (tx) => {
      // ق۷ پک: حذف یک سند هزینه از دورهٔ بسته هم همان نشت را دارد — تمام‌شدهٔ کالا را
      // تکان می‌دهد بدون این‌که هیچ عدد منتشرشده‌ای تغییر کند. پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, doc.occurredAt)

      // سرشکن‌ها با onDelete: Cascade می‌روند، ولی `landedUnitCost` و `totalCost` ستون‌های
      // ذخیره‌شده‌اند و خودشان برنمی‌گردند — بازمحاسبه باید در **همین** تراکنش باشد، وگرنه
      // بین حذف و بازمحاسبه، تمام‌شدهٔ کالاها یک هزینهٔ حذف‌شده را نشان می‌دهد.
      await tx.expenseDoc.delete({ where: { id } })
      await recomputeLandedCost(tx, affectedItemIds)
      for (const productionOrderId of affectedProductionOrderIds) {
        await recomputeProductionCost(tx, productionOrderId)
      }
    })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'هزینه'), 409)
    }
    throw err
  }

  return NextResponse.json({ success: true })
}

// فاز ۲۱ ق۵: ویرایش مبلغ سند هزینه از این مسیر عمداً پشتیبانی نمی‌شود (ببینید کامنت
// بالای فایل). این handler فقط برای جلوگیری از ویرایش سندهای سیستم‌ساخته است؛ بقیهٔ
// سندها هم از این مسیر ویرایش‌پذیر نیستند — حذف + ثبت مجدد راه درست است.
export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const doc = await db.expenseDoc.findFirst({
    where: { id, organizationId },
    select: { id: true, depreciationRunId: true, assetDisposalId: true },
  })
  if (!doc) return jsonError('سند هزینه یافت نشد', 404)

  // ق۵: سند سیستم‌ساخته باید از ماژول مربوطه مدیریت شود، نه از این endpoint.
  if (doc.depreciationRunId || doc.assetDisposalId) {
    return jsonError(
      'این سند توسط ماژول استهلاک یا واگذاری دارایی ثابت ساخته شده — برای تغییر آن از همان ماژول اقدام کنید',
      409,
    )
  }

  // فاز ۱۹ کارت ۰۸b: سندی که مدول ضایعات انبار ساخته (پیونددار از InventoryDiscrepancy)
  // باید از همان مدول حذف شود — اصلاح آن از دفتر مغایرت است.
  const wasteDiscrepancy = await db.inventoryDiscrepancy.findFirst({
    where: { expenseDocId: doc.id, organizationId },
    select: { id: true },
  })
  if (wasteDiscrepancy) {
    return jsonError(
      'این سند از دفتر مغایرت انبار ساخته شده — برای حذف آن از همان دفتر اقدام کنید',
      409,
    )
  }

  // برای سندهای دستی هم ویرایش از این مسیر پشتیبانی نمی‌شود.
  // حذف + ثبت مجدد همان اثر را دارد و ردش در دفتر روشن است.
  return jsonError('ویرایش سند هزینه پشتیبانی نمی‌شود — سند را حذف و دوباره ثبت کنید', 405)
}
