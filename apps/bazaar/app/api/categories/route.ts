// Source: apps/bazaar/app/api/products/route.ts (الگوی GET/POST + محدودهٔ سازمانی)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { categoryApiSchema } from '../../(protected)/categories/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'
import { computeCategoryPath } from './path'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  // بدون صفحه‌بندی و بدون جستجوی سمت سرور — تعداد دسته‌بندی‌های هر سازمان کم است و
  // ساختار درختی (parentId) با صفحه‌بندی شکسته می‌شود (والد ممکن است در صفحه‌ای دیگر باشد).
  // فیلتر/جستجو سمت کلاینت روی همین لیست کامل انجام می‌شود.
  const items = await db.category.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  // مرز چندمستأجری: organizationId همیشه از سشن می‌آید، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = categoryApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if (data.parentId) {
    const parent = await db.category.findFirst({ where: { id: data.parentId, organizationId } })
    if (!parent) return jsonError('دستهٔ والد یافت نشد', 422)
  }

  // بررسی تکراری بودن بر اساس نام، نه اسلاگ — نام‌های فارسی چون ASCII ندارند به یک اسلاگ
  // تصادفی متفاوت می‌افتند (نگاه کنید به slugify در lib/api-helpers.ts)، پس دو دستهٔ هم‌نام فارسی
  // هرگز در اسلاگ برخورد نمی‌کنند و این تنها راه واقعی تشخیص تکراری بودن است.
  const existing = await db.category.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' } },
  })
  if (existing) return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  // یکتایی skuPrefix/numericCode پیش از create چک می‌شود تا پیام خطا دقیق‌تر از P2002 خام باشد
  const conflictingPrefix = await db.category.findFirst({
    where: { organizationId, skuPrefix: data.skuPrefix },
  })
  if (conflictingPrefix) {
    return jsonError(`پیشوند SKU «${data.skuPrefix}» قبلاً برای دستهٔ «${conflictingPrefix.name}» استفاده شده است`, 409)
  }
  const conflictingCode = await db.category.findFirst({
    where: { organizationId, numericCode: data.numericCode },
  })
  if (conflictingCode) {
    return jsonError(`کد عددی «${data.numericCode}» قبلاً برای دستهٔ «${conflictingCode.name}» استفاده شده است`, 409)
  }

  const slug = slugify(data.name)

  try {
    // کارت ۲۷ — path/depth ماتریالیزه: id پیش از insert ساخته می‌شود، خوانش والد
    // (اگر parentId دارد) و insert در یک تراکنش‌اند (docs این فایل: path.ts).
    const category = await db.$transaction(async (tx) => {
      const { id, path, depth } = await computeCategoryPath(tx, data.parentId ?? null)
      return tx.category.create({
        data: {
          id,
          path,
          depth,
          organizationId,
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
    })
    return NextResponse.json({ success: true, data: category }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
