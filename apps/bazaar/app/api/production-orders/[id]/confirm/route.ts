// فاز ۱۷ گام ۳ (سند بند ۳-۳): تأیید سند تولید.
//
// ⚠️ همهٔ اثرها در **یک `$transaction`**‌اند و این عمدی است (تلهٔ ۶-۱):
//   ۱. اسنپ‌شات دوبارهٔ بهای ورودی‌ها — «در لحظهٔ مصرف»، که همین لحظه است
//   ۲. ثبت کمبود ورودی روی خودِ سند (بلاک نمی‌کند، ولی ثبت می‌شود)
//   ۳. `StockMove` منفی `PRODUCTION_OUT` برای هر ورودی
//   ۴. محاسبهٔ `totalCost` و `outputUnitCost`
//   ۵. `StockMove` مثبت `PRODUCTION_IN` برای خروجی، با `unitCost = outputUnitCost`
//   ۶. به‌روزرسانی `Product.currentUnitCost` کالای خروجی
//   ۷. status = CONFIRMED
//
// اگر این‌ها جدا بودند، یک خطای وسط کار یعنی مواد اولیه از انبار کم شده ولی کالای
// تولیدشده وارد نشده — و بهای تمام‌شدهٔ آن تولید برای همیشه گم می‌شد.
//
// ⚠️ ترتیب ۴ بعد از ۱ اجباری است: بها باید روی اسنپ‌شات تازه حساب شود، نه روی عددی که
// موقع پیش‌نویس ذخیره شده بود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { openProductionShortageDiscrepancy } from '@/lib/inventory/open-discrepancy'
import { buildProductionInputs, buildWarnings } from '@/lib/production/build-inputs'
import { recomputeProductionCost } from '@/lib/production/recompute-production-cost'
import { computeMassBalance, formatMassBalanceMessage } from '@/lib/production/mass-balance'
import { PRODUCTION_ORDER_INCLUDE } from '@/lib/production/load-order'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const order = await db.productionOrder.findFirst({
    where: { id, organizationId },
    include: { inputs: { orderBy: { id: 'asc' } } },
  })
  if (!order) return jsonError('سند تولید یافت نشد', 404)
  if (order.status === 'CONFIRMED') return jsonError('این سند تولید قبلاً تأیید شده است', 409)
  if (order.status !== 'DRAFT') return jsonError('فقط سند تولید پیش‌نویس قابل تأیید است', 409)
  if (order.outputQty <= 0) return jsonError('مقدار خروجی باید بزرگ‌تر از صفر باشد', 422)

  // «بررسی تراز تولید» (فیچر واحد واقعی) — همان مقادیر پایهٔ ذخیره‌شده، فقط برای
  // فرمت‌دهی به واحد نمایش لازم است بُعد هر کالا معلوم شود.
  const balanceProductIds = Array.from(new Set([order.outputProductId, ...order.inputs.map((i) => i.productId)]))
  const balanceProducts = await db.product.findMany({
    where: { id: { in: balanceProductIds } },
    select: { id: true, unitCode: true },
  })
  const unitCodeByProductId = new Map(balanceProducts.map((p) => [p.id, p.unitCode]))
  const massBalance = computeMassBalance(
    order.inputs.map((i) => ({ qtyBase: i.qty, unitCode: unitCodeByProductId.get(i.productId) ?? null })),
    { qtyBase: order.outputQty, unitCode: unitCodeByProductId.get(order.outputProductId) ?? null },
  )

  const now = new Date()
  let warnings: string[] = []

  try {
    await db.$transaction(async (tx) => {
      // ق۷ پک: دورهٔ بسته‌ای که `producedAt` داخلش می‌افتد این تأیید را رد می‌کند —
      // پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, order.producedAt)

      // قفل خوش‌بینانه روی خودِ وضعیت — همان الگوی تأیید فاکتور خرید. بدون این، دو
      // درخواست هم‌زمان هر دو `StockMove` می‌ساختند و موجودی دو برابر جابه‌جا می‌شد.
      const claimed = await tx.productionOrder.updateMany({
        where: { id: order.id, organizationId, status: 'DRAFT' },
        data: { status: 'CONFIRMED', confirmedAt: now },
      })
      if (claimed.count === 0) throw new Error('ALREADY_CONFIRMED')

      // ۱ و ۲ — اسنپ‌شات تازهٔ بها و کمبود، **در لحظهٔ مصرف**.
      //
      // چرا دوباره و نه استفاده از عدد پیش‌نویس: بین ثبت پیش‌نویس و تأیید ممکن است
      // فاکتور خریدی تأیید شده و بهای همان ماده عوض شده باشد. سند بند ۳-۳ می‌گوید
      // `unitCost` اسنپ‌شات «لحظهٔ مصرف» است، و مصرف همین حالا اتفاق می‌افتد.
      const built = await buildProductionInputs(tx, {
        organizationId,
        inputs: order.inputs.map((i) => ({ productId: i.productId, qty: i.qty })),
      })
      warnings = [...buildWarnings(built), ...(massBalance ? [formatMassBalanceMessage(massBalance)] : [])]

      for (let i = 0; i < order.inputs.length; i++) {
        const row = order.inputs[i]!
        const fresh = built.rows[i]!
        await tx.productionInput.update({
          where: { id: row.id },
          data: {
            unitCost: fresh.unitCost,
            amount: fresh.amount,
            stockQtyAtProduction: fresh.stockQtyAtProduction,
            shortageQty: fresh.shortageQty,
          },
        })

        // فاز ۱۹ کارت ۰۲ (سند §۲-۲ ردیف ۱): ردیف دفتر مغایرت باز برای کمبود همین
        // ورودی — هنوز داخل همین `$transaction`، پیش از خروج ماده از انبار. اگر این‌جا
        // نبود و بعد از تراکنش می‌آمد، شکست بین این دو یعنی موجودی کم شده ولی هیچ
        // ردیفی برای بررسی بعدی (فاز ۱۹) ثبت نشده بود — همان تلهٔ ۶-۱ بالا.
        await openProductionShortageDiscrepancy(tx, {
          organizationId,
          productId: row.productId,
          productionInputId: row.id,
          shortageQty: fresh.shortageQty,
          stockQtyAtProduction: fresh.stockQtyAtProduction,
          createdById: user.id,
        })

        // ۳ — خروج ماده از انبار.
        //
        // ⚠️ کمبود موجودی این‌جا **بلاک نمی‌کند** و `stockQty` می‌تواند منفی شود. تصمیم
        // سعید، و سازگار با تصمیم تثبیت‌شدهٔ بازار که فروش هم به‌خاطر موجودی بلاک
        // نمی‌شود. کمبود بالاتر روی `ProductionInput.shortageQty` ثبت شد تا بعداً در
        // دفتر مغایرت (فاز ۱۹) بررسی شود.
        await applyStockMove(tx, {
          organizationId,
          productId: row.productId,
          type: 'PRODUCTION_OUT',
          qty: -row.qty,
          unitCost: fresh.unitCost,
          note: `مصرف در تولید — سند ${order.id.slice(0, 8)}`,
          createdById: user.id,
        })
      }

      // ۴ — بها روی اسنپ‌شات تازه.
      const cost = await recomputeProductionCost(tx, order.id)
      if (!cost) throw new Error('ORDER_VANISHED')

      // ۵ — ورود کالای تولیدشده.
      //
      // ⚠️ `unitCost` این حرکت عدد **گردشده** است، در حالی که عدد دقیق روی
      // `ProductionOrder.totalCost` می‌ماند. کاردکس یک دفتر رویداد است و ستون
      // `unitCost` آن per-unit؛ عدد ممیزی‌پذیر همان `totalCost` است (انحراف ۶ سند).
      await applyStockMove(tx, {
        organizationId,
        productId: order.outputProductId,
        type: 'PRODUCTION_IN',
        qty: order.outputQty,
        unitCost: cost.outputUnitCost,
        note: `تولید — سند ${order.id.slice(0, 8)}`,
        createdById: user.id,
      })

      // ۶ — «آخرین بهای تمام‌شدهٔ شناخته‌شده» کالای خروجی.
      //
      // ⚠️ `purchasePrice` عمداً دست نمی‌خورد: آن «آخرین قیمت خرید» است و کالای تولیدی
      // اصلاً خریداری نشده. `currentUnitCost` همان عدد تقریبیِ در-دسترسی است که
      // قیمت‌گذاری روزمره لازم دارد (سند بند ۴-۳، جدول «دو عدد سود»).
      await tx.product.update({
        where: { id: order.outputProductId },
        data: { currentUnitCost: cost.outputUnitCost },
      })
    })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'سند'), 409)
    }
    const message = (err as Error).message
    if (message === 'ALREADY_CONFIRMED') return jsonError('این سند تولید قبلاً تأیید شده است', 409)
    if (message === 'ORDER_VANISHED') return jsonError('سند تولید یافت نشد', 404)
    throw err
  }

  const confirmed = await db.productionOrder.findUnique({
    where: { id: order.id },
    include: PRODUCTION_ORDER_INCLUDE,
  })

  return NextResponse.json({ success: true, data: confirmed, warnings })
}
