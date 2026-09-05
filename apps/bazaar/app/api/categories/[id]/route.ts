// Source: apps/bazaar/app/api/products/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { categoryApiSchema } from '../../../(protected)/categories/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.category.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دسته‌بندی یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = categoryApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if (data.parentId === id) {
    return jsonError('یک دسته‌بندی نمی‌تواند والد خودش باشد', 422)
  }

  if (data.parentId) {
    const parent = await db.category.findFirst({ where: { id: data.parentId, organizationId } })
    if (!parent) return jsonError('دستهٔ والد یافت نشد', 422)

    // جلوگیری از حلقه در درخت: والد جدید نباید یکی از فرزندان (در هر عمقی) خود این دسته باشد
    let cursor: string | null = data.parentId
    while (cursor) {
      const node: { parentId: string | null } | null = await db.category.findFirst({
        where: { id: cursor, organizationId },
        select: { parentId: true },
      })
      if (!node) break
      if (node.parentId === id) {
        return jsonError('انتخاب این والد باعث ایجاد حلقه در درخت دسته‌بندی می‌شود', 422)
      }
      cursor = node.parentId
    }
  }

  // بررسی تکراری بودن بر اساس نام، نه اسلاگ (دلیل در apps/bazaar/app/api/categories/route.ts)
  const conflicting = await db.category.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
  })
  if (conflicting) return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  const conflictingPrefix = await db.category.findFirst({
    where: { organizationId, skuPrefix: data.skuPrefix, id: { not: id } },
  })
  if (conflictingPrefix) {
    return jsonError(`پیشوند SKU «${data.skuPrefix}» قبلاً برای دستهٔ «${conflictingPrefix.name}» استفاده شده است`, 409)
  }
  const conflictingCode = await db.category.findFirst({
    where: { organizationId, numericCode: data.numericCode, id: { not: id } },
  })
  if (conflictingCode) {
    return jsonError(`کد عددی «${data.numericCode}» قبلاً برای دستهٔ «${conflictingCode.name}» استفاده شده است`, 409)
  }

  const slug = slugify(data.name)

  try {
    const category = await db.category.update({
      where: { id },
      data: {
        name: data.name,
        slug,
        parentId: data.parentId ?? null,
        skuPrefix: data.skuPrefix,
        numericCode: data.numericCode,
        discountPercent: data.discountPercent,
        // فاز ۱۷ بخش ج — override قاعدهٔ قیمت فروش. null یعنی «از سازمان ارث ببر».
        pricingMarkupPercent: data.pricingMarkupPercent ?? null,
        pricingThreshold: data.pricingThreshold ?? null,
        pricingStepBelow: data.pricingStepBelow ?? null,
        pricingStepAtOrAbove: data.pricingStepAtOrAbove ?? null,
      },
    })
    return NextResponse.json({ success: true, data: category })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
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
  const existing = await db.category.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دسته‌بندی یافت نشد', 404)

  // حذف را برای دسته‌های دارای محصول یا زیردسته مسدود می‌کنیم (به‌جای null کردن خودکار FK)
  // چون این تصمیم (پاک‌شدن دستهٔ یک محصول در پس‌زمینه) باید آگاهانه توسط اپراتور گرفته شود،
  // نه ضمنیِ عملیات حذف.
  const [productCount, childCount] = await Promise.all([
    db.product.count({ where: { organizationId, categoryId: id } }),
    db.category.count({ where: { organizationId, parentId: id } }),
  ])

  if (productCount > 0) {
    return jsonError(
      `این دسته‌بندی به ${productCount} محصول متصل است و قابل حذف نیست. ابتدا محصولات را به دستهٔ دیگری منتقل کنید.`,
      409,
    )
  }
  if (childCount > 0) {
    return jsonError(
      `این دسته‌بندی دارای ${childCount} زیردسته است و قابل حذف نیست. ابتدا زیردسته‌ها را حذف یا منتقل کنید.`,
      409,
    )
  }

  await db.category.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
