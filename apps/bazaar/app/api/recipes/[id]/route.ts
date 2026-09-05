// فاز ۱۷ گام ۳ — خواندن/ویرایش/حذف یک فرمول.
//
// ⚠️ برخلاف سند تولید، فرمول **همیشه** قابل ویرایش است: فرمول یک قالب است، نه یک سند
// مالی. ویرایشش هیچ سند تولیدِ گذشته‌ای را عوض نمی‌کند، چون `ProductionInput` مقدار و
// بها را در لحظهٔ خودش **اسنپ‌شات** گرفته و به فرمول ارجاع زنده ندارد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { recipeUpdateSchema } from '../../production-orders/validation'
import { RECIPE_INCLUDE } from '@/lib/production/recipe-include'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const recipe = await db.recipe.findFirst({
    where: { id, organizationId },
    include: RECIPE_INCLUDE,
  })
  if (!recipe) return jsonError('فرمول یافت نشد', 404)

  return NextResponse.json({ success: true, data: recipe })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.recipe.findFirst({
    where: { id, organizationId },
    select: { id: true, outputProductId: true },
  })
  if (!existing) return jsonError('فرمول یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = recipeUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const productIds = [
    ...new Set([
      ...(data.outputProductId ? [data.outputProductId] : []),
      ...(data.inputs?.map((i) => i.productId) ?? []),
    ]),
  ]
  if (productIds.length > 0) {
    const products = await db.product.findMany({
      where: { id: { in: productIds }, organizationId },
      select: { id: true },
    })
    if (products.length !== productIds.length) return jsonError('یکی از کالاها یافت نشد', 404)
  }

  const effectiveOutputProductId = data.outputProductId ?? existing.outputProductId
  if (data.inputs?.some((i) => i.productId === effectiveOutputProductId)) {
    return jsonError('کالای خروجی نمی‌تواند هم‌زمان ورودی همان فرمول باشد', 422)
  }

  if (data.name) {
    const duplicate = await db.recipe.findFirst({
      where: { organizationId, name: data.name, id: { not: id } },
      select: { id: true },
    })
    if (duplicate) return jsonError('فرمولی با این نام از قبل هست', 409)
  }

  const recipe = await db.$transaction(async (tx) => {
    if (data.inputs) {
      // جایگزینی کامل — همان الگوی اقلام فاکتور پیش‌نویس
      await tx.recipeInput.deleteMany({ where: { recipeId: id } })
    }
    return tx.recipe.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.outputProductId ? { outputProductId: data.outputProductId } : {}),
        ...(data.outputQty !== undefined ? { outputQty: data.outputQty } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.note !== undefined ? { note: data.note?.trim() || null } : {}),
        ...(data.inputs ? { inputs: { create: data.inputs } } : {}),
      },
      include: RECIPE_INCLUDE,
    })
  })

  return NextResponse.json({ success: true, data: recipe })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.recipe.findFirst({
    where: { id, organizationId },
    select: { id: true, _count: { select: { productionOrders: true } } },
  })
  if (!existing) return jsonError('فرمول یافت نشد', 404)

  // ⚠️ فرمولی که سند تولید به آن ارجاع دارد حذف نمی‌شود، **غیرفعال** می‌شود. حذفش
  // `ProductionOrder.recipeId` را به null می‌برد (onDelete: SetNull) و آن‌وقت دیگر
  // معلوم نیست آن تولید با چه قالبی انجام شده — یک اطلاعات تاریخی که برگشت‌پذیر نیست.
  if (existing._count.productionOrders > 0) {
    return jsonError(
      'این فرمول در سند تولید استفاده شده و حذف نمی‌شود — به‌جایش غیرفعالش کنید',
      409,
    )
  }

  await db.recipe.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
