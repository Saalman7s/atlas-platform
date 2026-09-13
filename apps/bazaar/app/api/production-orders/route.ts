// فاز ۱۷ گام ۳ (سند بند ۳-۳ و ۴-۲): سند تولید/فرآوری/بسته‌بندی.
//
// هر سه حالت آوین با **یک** ساختار و بدون هیچ شاخهٔ جدا:
//   • فروش دست‌نخورده  ⟹ اصلاً سند تولید ندارد
//   • بسته‌بندی و لیبل  ⟹ ورودی‌ها شامل کالای فله (+ اختیاراً ظرف و لیبلِ انباردار)
//   • فرآوری واقعی      ⟹ چند ورودی با مقدار خروجی متفاوت
//
// ⚠️ دسترسی: طبق تلهٔ ۶-۸ سند فقط ADMIN/SUPER_ADMIN — بهای تمام‌شده دادهٔ مالی است و
// اپراتور صندوق نباید ببیند با چه بهایی تولید شده.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay, tehranDateRangeToUtc } from '@/lib/reports/date-range'
import {
  EXPENSE_LINE_ERROR_MESSAGES,
  ExpenseLineError,
  replaceExpenseLines,
} from '@/lib/costing/expense-lines'
import { buildProductionInputs, buildWarnings, ProductionInputError } from '@/lib/production/build-inputs'
import { buildOutputYieldWarning } from '@/lib/production/output-yield-warning'
import { computeMassBalance, formatMassBalanceMessage, type MassBalanceInput } from '@/lib/production/mass-balance'
import { recomputeProductionCost } from '@/lib/production/recompute-production-cost'
import { convertDisplayQty } from '@/lib/units/convert-request-qty'
import { loadProductionOrder } from '@/lib/production/load-order'
import { productionOrderCreateSchema, productionStatusValues } from './validation'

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
  const statusParam = sp.get('status')
  const status =
    statusParam && (productionStatusValues as readonly string[]).includes(statusParam)
      ? (statusParam as (typeof productionStatusValues)[number])
      : undefined
  const from = sp.get('from')
  const to = sp.get('to')
  // فقط سندهایی که کمبود ورودی داشتند — دادهٔ خام دفتر مغایرت فاز ۱۹
  const onlyShortage = sp.get('shortage') === '1'

  const where = {
    organizationId,
    ...(status ? { status } : {}),
    ...(from && to ? { producedAt: tehranDateRangeToUtc(from, to) } : {}),
    ...(onlyShortage ? { inputs: { some: { shortageQty: { gt: 0 } } } } : {}),
    ...(q
      ? {
          OR: [
            { outputProduct: { name: { contains: q, mode: 'insensitive' as const } } },
            { recipe: { name: { contains: q, mode: 'insensitive' as const } } },
            { note: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.productionOrder.findMany({
      where,
      include: {
        outputProduct: { select: { id: true, name: true, sku: true, unit: true } },
        recipe: { select: { id: true, name: true } },
        inputs: {
          include: { product: { select: { id: true, name: true, unit: true } } },
          orderBy: { id: 'asc' },
        },
        expenseLines: {
          select: { id: true, title: true, amount: true },
          orderBy: { id: 'asc' },
        },
        createdBy: { select: { name: true } },
      },
      orderBy: [{ producedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.productionOrder.count({ where }),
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

  const parsed = productionOrderCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const producedAt = startOfTehranDay(new Date(data.producedAt))
  if (Number.isNaN(producedAt.getTime())) return jsonError('تاریخ تولید نامعتبر است', 422)

  const outputProduct = await db.product.findFirst({
    where: { id: data.outputProductId, organizationId },
    select: { id: true, unitCode: true },
  })
  if (!outputProduct) return jsonError('کالای خروجی یافت نشد', 404)

  const recipeId = data.recipeId?.trim() || null
  if (recipeId) {
    const recipe = await db.recipe.findFirst({
      where: { id: recipeId, organizationId },
      select: { id: true },
    })
    if (!recipe) return jsonError('ترکیب یافت نشد', 404)
  }

  // ⚠️ یک کالا نمی‌تواند هم‌زمان ورودی و خروجی یک سند باشد: `StockMove` مثبت و منفی
  // روی همان کالا همدیگر را خنثی می‌کنند و بهای خروجی به خودش ارجاع می‌دهد (حلقه).
  if (data.inputs.some((i) => i.productId === data.outputProductId)) {
    return jsonError('کالای خروجی نمی‌تواند هم‌زمان ورودی همان سند باشد', 422)
  }

  // فیچر «واحد واقعی اندازه‌گیری»: outputQty/expectedOutputQty نسبت به واحد نمایش
  // کالای خروجی وارد شده‌اند؛ پیش از هر محاسبه‌ای به واحد پایه تبدیل می‌شوند.
  const outputConverted = convertDisplayQty(data.outputQty, outputProduct.unitCode)
  if (!outputConverted.ok) return jsonError(`مقدار خروجی: ${outputConverted.error}`, 422)

  let expectedOutputQtyBase: number | null = null
  if (data.expectedOutputQty != null) {
    const expectedConverted = convertDisplayQty(data.expectedOutputQty, outputProduct.unitCode)
    if (!expectedConverted.ok) return jsonError(`مقدار مورد انتظار: ${expectedConverted.error}`, 422)
    expectedOutputQtyBase = expectedConverted.qtyBase
  }

  const inputProductIds = Array.from(new Set(data.inputs.map((i) => i.productId)))
  const inputProducts = inputProductIds.length
    ? await db.product.findMany({
        where: { id: { in: inputProductIds }, organizationId },
        select: { id: true, name: true, unitCode: true },
      })
    : []
  if (inputProducts.length !== inputProductIds.length) return jsonError('یکی از کالاهای ورودی یافت نشد', 404)
  const inputProductById = new Map(inputProducts.map((p) => [p.id, p]))

  const convertedInputs: Array<{ productId: string; qty: number }> = []
  const massBalanceInputs: MassBalanceInput[] = []
  for (const input of data.inputs) {
    const product = inputProductById.get(input.productId)!
    const converted = convertDisplayQty(input.qty, product.unitCode)
    if (!converted.ok) return jsonError(`کالای «${product.name}»: ${converted.error}`, 422)
    convertedInputs.push({ productId: input.productId, qty: converted.qtyBase })
    massBalanceInputs.push({ qtyBase: converted.qtyBase, unitCode: product.unitCode })
  }

  // «بررسی تراز تولید» — فقط وقتی ورودی‌ها و خروجی همه هم‌بُعدند (مثلاً همه وزن).
  // بُعدهای ناهمگون (وزن ← حجم) عمداً هیچ نتیجه‌ای نمی‌دهند — نه هشدار خالی.
  const massBalance = computeMassBalance(massBalanceInputs, {
    qtyBase: outputConverted.qtyBase,
    unitCode: outputProduct.unitCode,
  })

  let warnings: string[] = []

  try {
    const order = await db.$transaction(async (tx) => {
      const built = await buildProductionInputs(tx, { organizationId, inputs: convertedInputs })
      warnings = [
        ...buildWarnings(built),
        ...buildOutputYieldWarning(outputConverted.qtyBase, expectedOutputQtyBase),
        ...(massBalance ? [formatMassBalanceMessage(massBalance)] : []),
      ]

      const created = await tx.productionOrder.create({
        data: {
          organizationId,
          recipeId,
          outputProductId: data.outputProductId,
          outputQty: outputConverted.qtyBase,
          expectedOutputQty: expectedOutputQtyBase,
          producedAt,
          status: 'DRAFT',
          note: data.note?.trim() || null,
          createdById: user.id,
          inputs: { create: built.rows },
        },
        select: { id: true },
      })

      // ردیف‌های هزینهٔ این سند (اجرت، بسته‌بندی، ظرف، لیبل، …) — **در همان تراکنش**.
      // همان مکانیزم فاکتور خرید: هرکدام یک ExpenseDoc با kind = PRODUCT_COST که ۱۰۰٪
      // به همین سند تخصیص می‌خورد، نه یک جدول موازی.
      if (data.expenseLines?.length) {
        await replaceExpenseLines(tx, {
          organizationId,
          source: { kind: 'PRODUCTION_ORDER', productionOrderId: created.id },
          lines: data.expenseLines,
          occurredAt: producedAt, // تلهٔ ۶-۵: تاریخ رویداد، نه تاریخ ثبت
          createdById: user.id,
        })
      }

      // بها همین‌جا هم حساب می‌شود تا کاربر روی پیش‌نویس ببیند چه درمی‌آید. عدد نهایی
      // سر تأیید دوباره محاسبه می‌شود چون بهای ورودی‌ها آن‌وقت دوباره اسنپ‌شات می‌شود.
      await recomputeProductionCost(tx, created.id)

      return loadProductionOrder(tx, created.id)
    })

    return NextResponse.json({ success: true, data: order, warnings }, { status: 201 })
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
