// فاز ۱۷ گام ۳ — خواندن/ویرایش/حذف یک سند تولید.
//
// ⚠️ فقط سند DRAFT قابل ویرایش یا حذف است، دقیقاً به همان دلیل فاکتور خرید: بعد از
// تأیید، سند روی موجودی (`StockMove` منفی برای ورودی‌ها و مثبت برای خروجی) و روی
// `Product.currentUnitCost` اثر گذاشته و ویرایشش یعنی دستکاری خاموش کاردکس.
// ابطال سند تأییدشده جریان جداگانه‌ای است و مثل ابطال فاکتور خرید (انحراف ۱۱) در این
// گام ساخته نشد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import {
  EXPENSE_LINE_ERROR_MESSAGES,
  ExpenseLineError,
  replaceExpenseLines,
} from '@/lib/costing/expense-lines'
import {
  buildProductionInputs,
  buildWarnings,
  ProductionInputError,
} from '@/lib/production/build-inputs'
import { recomputeProductionCost } from '@/lib/production/recompute-production-cost'
import { buildOutputYieldWarning } from '@/lib/production/output-yield-warning'
import { PRODUCTION_ORDER_INCLUDE, loadProductionOrder } from '@/lib/production/load-order'
import { productionOrderUpdateSchema } from '../validation'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const order = await db.productionOrder.findFirst({
    where: { id, organizationId },
    include: PRODUCTION_ORDER_INCLUDE,
  })
  if (!order) return jsonError('سند تولید یافت نشد', 404)

  return NextResponse.json({ success: true, data: order })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.productionOrder.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      status: true,
      producedAt: true,
      outputProductId: true,
      outputQty: true,
      expectedOutputQty: true,
    },
  })
  if (!existing) return jsonError('سند تولید یافت نشد', 404)
  if (existing.status !== 'DRAFT') {
    return jsonError('فقط سند تولید پیش‌نویس قابل ویرایش است', 409)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = productionOrderUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  let producedAt: Date | undefined
  if (data.producedAt) {
    producedAt = startOfTehranDay(new Date(data.producedAt))
    if (Number.isNaN(producedAt.getTime())) return jsonError('تاریخ تولید نامعتبر است', 422)
  }

  if (data.outputProductId) {
    const outputProduct = await db.product.findFirst({
      where: { id: data.outputProductId, organizationId },
      select: { id: true },
    })
    if (!outputProduct) return jsonError('کالای خروجی یافت نشد', 404)
  }

  let recipeId: string | null | undefined
  if (data.recipeId !== undefined) {
    recipeId = data.recipeId?.trim() || null
    if (recipeId) {
      const recipe = await db.recipe.findFirst({
        where: { id: recipeId, organizationId },
        select: { id: true },
      })
      if (!recipe) return jsonError('فرمول یافت نشد', 404)
    }
  }

  const effectiveOutputProductId = data.outputProductId ?? existing.outputProductId
  if (data.inputs?.some((i) => i.productId === effectiveOutputProductId)) {
    return jsonError('کالای خروجی نمی‌تواند هم‌زمان ورودی همان سند باشد', 422)
  }

  let warnings: string[] = []

  try {
    const order = await db.$transaction(async (tx) => {
      if (data.inputs) {
        const built = await buildProductionInputs(tx, { organizationId, inputs: data.inputs })
        warnings = buildWarnings(built)
        // جایگزینی کامل، مثل اقلام فاکتور پیش‌نویس: فرم کل مجموعه را می‌فرستد و سرور
        // مجموعهٔ قبلی را دور می‌ریزد، پس «ورودی‌ای که کاربر حذف کرد» ردیابی جدا نمی‌خواهد.
        await tx.productionInput.deleteMany({ where: { productionOrderId: id } })
        await tx.productionInput.createMany({
          data: built.rows.map((row) => ({ ...row, productionOrderId: id })),
        })
      }

      await tx.productionOrder.update({
        where: { id },
        data: {
          ...(recipeId !== undefined ? { recipeId } : {}),
          ...(data.outputProductId ? { outputProductId: data.outputProductId } : {}),
          ...(data.outputQty !== undefined ? { outputQty: data.outputQty } : {}),
          ...(data.expectedOutputQty !== undefined
            ? { expectedOutputQty: data.expectedOutputQty }
            : {}),
          ...(producedAt ? { producedAt } : {}),
          ...(data.note !== undefined ? { note: data.note?.trim() || null } : {}),
        },
      })

      // ⚠️ برخلاف فاکتور خرید، این‌جا نیازی به «بازسرشکن پس از تغییر اقلام» نیست:
      // سرشکن سند تولید به **خودِ سند** می‌خورد نه به ردیف‌های ورودی، پس حذف و ساخت
      // دوبارهٔ ورودی‌ها هیچ `ExpenseAllocation`ی را با Cascade نمی‌برد.
      if (data.expenseLines !== undefined) {
        await replaceExpenseLines(tx, {
          organizationId,
          source: { kind: 'PRODUCTION_ORDER', productionOrderId: id },
          lines: data.expenseLines,
          occurredAt: producedAt ?? existing.producedAt,
          createdById: user.id,
        })
      }

      warnings = [
        ...warnings,
        ...buildOutputYieldWarning(
          data.outputQty ?? existing.outputQty,
          data.expectedOutputQty !== undefined
            ? data.expectedOutputQty
            : existing.expectedOutputQty,
        ),
      ]

      await recomputeProductionCost(tx, id)
      return loadProductionOrder(tx, id)
    })

    return NextResponse.json({ success: true, data: order, warnings })
  } catch (err) {
    if (err instanceof ExpenseLineError) {
      return jsonError(EXPENSE_LINE_ERROR_MESSAGES[err.message] ?? 'ردیف هزینه نامعتبر است', 422)
    }
    if (err instanceof ProductionInputError) {
      return jsonError('یکی از کالاهای ورودی یافت نشد', 404)
    }
    throw err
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
  const existing = await db.productionOrder.findFirst({
    where: { id, organizationId },
    select: { id: true, status: true },
  })
  if (!existing) return jsonError('سند تولید یافت نشد', 404)
  if (existing.status !== 'DRAFT') {
    return jsonError('فقط سند تولید پیش‌نویس قابل حذف است', 409)
  }

  // ورودی‌ها و **ردیف‌های هزینه** هر دو با onDelete: Cascade می‌روند — ردیف هزینه یک
  // `ExpenseDoc` متعلق به همین سند است، پس حذف سند یعنی آن هزینه هم دیگر در گزارش
  // دوره نیست. سند DRAFT هنوز هیچ StockMove نساخته، پس حذف واقعی است نه ابطال.
  await db.productionOrder.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
