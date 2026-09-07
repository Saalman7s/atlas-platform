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
import { computeMassBalance, formatMassBalanceMessage, type MassBalanceInput } from '@/lib/production/mass-balance'
import { PRODUCTION_ORDER_INCLUDE, loadProductionOrder } from '@/lib/production/load-order'
import { convertDisplayQty } from '@/lib/units/convert-request-qty'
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

  // فیچر «واحد واقعی اندازه‌گیری»: outputQty/expectedOutputQty نسبت به واحد نمایش
  // کالای خروجیِ **مؤثر** است — چه از این درخواست بیاید چه از سند موجود.
  const effectiveOutputProductIdForUnit = data.outputProductId ?? existing.outputProductId
  const outputProductForUnit = await db.product.findFirst({
    where: { id: effectiveOutputProductIdForUnit, organizationId },
    select: { id: true, unitCode: true },
  })
  if (!outputProductForUnit) return jsonError('کالای خروجی یافت نشد', 404)

  let outputQtyBase: number | undefined
  if (data.outputQty !== undefined) {
    const converted = convertDisplayQty(data.outputQty, outputProductForUnit.unitCode)
    if (!converted.ok) return jsonError(`مقدار خروجی: ${converted.error}`, 422)
    outputQtyBase = converted.qtyBase
  }

  let expectedOutputQtyBase: number | null | undefined
  if (data.expectedOutputQty !== undefined) {
    if (data.expectedOutputQty === null) {
      expectedOutputQtyBase = null
    } else {
      const converted = convertDisplayQty(data.expectedOutputQty, outputProductForUnit.unitCode)
      if (!converted.ok) return jsonError(`مقدار مورد انتظار: ${converted.error}`, 422)
      expectedOutputQtyBase = converted.qtyBase
    }
  }

  let convertedInputs: Array<{ productId: string; qty: number }> | undefined
  let massBalanceInputs: MassBalanceInput[] | undefined
  if (data.inputs) {
    const inputProductIds = Array.from(new Set(data.inputs.map((i) => i.productId)))
    const inputProducts = inputProductIds.length
      ? await db.product.findMany({
          where: { id: { in: inputProductIds }, organizationId },
          select: { id: true, name: true, unitCode: true },
        })
      : []
    if (inputProducts.length !== inputProductIds.length) return jsonError('یکی از کالاهای ورودی یافت نشد', 404)
    const inputProductById = new Map(inputProducts.map((p) => [p.id, p]))

    convertedInputs = []
    massBalanceInputs = []
    for (const input of data.inputs) {
      const product = inputProductById.get(input.productId)!
      const converted = convertDisplayQty(input.qty, product.unitCode)
      if (!converted.ok) return jsonError(`کالای «${product.name}»: ${converted.error}`, 422)
      convertedInputs.push({ productId: input.productId, qty: converted.qtyBase })
      massBalanceInputs.push({ qtyBase: converted.qtyBase, unitCode: product.unitCode })
    }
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
        const built = await buildProductionInputs(tx, { organizationId, inputs: convertedInputs! })
        warnings = buildWarnings(built)
        // جایگزینی کامل، مثل اقلام فاکتور پیش‌نویس: فرم کل مجموعه را می‌فرستد و سرور
        // مجموعهٔ قبلی را دور می‌ریزد، پس «ورودی‌ای که کاربر حذف کرد» ردیابی جدا نمی‌خواهد.
        await tx.productionInput.deleteMany({ where: { productionOrderId: id } })
        await tx.productionInput.createMany({
          data: built.rows.map((row) => ({ ...row, productionOrderId: id })),
        })

        // «بررسی تراز تولید» — فقط وقتی ورودی‌ها (همین درخواست) عوض شده باشند و همه
        // با خروجی هم‌بُعد باشند. بُعدهای ناهمگون هیچ نتیجه‌ای نمی‌دهند.
        const effectiveOutputQtyBase = outputQtyBase ?? existing.outputQty
        const massBalance = computeMassBalance(massBalanceInputs!, {
          qtyBase: effectiveOutputQtyBase,
          unitCode: outputProductForUnit.unitCode,
        })
        if (massBalance) warnings = [...warnings, formatMassBalanceMessage(massBalance)]
      }

      await tx.productionOrder.update({
        where: { id },
        data: {
          ...(recipeId !== undefined ? { recipeId } : {}),
          ...(data.outputProductId ? { outputProductId: data.outputProductId } : {}),
          ...(outputQtyBase !== undefined ? { outputQty: outputQtyBase } : {}),
          ...(expectedOutputQtyBase !== undefined ? { expectedOutputQty: expectedOutputQtyBase } : {}),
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
          outputQtyBase ?? existing.outputQty,
          expectedOutputQtyBase !== undefined ? expectedOutputQtyBase : existing.expectedOutputQty,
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
