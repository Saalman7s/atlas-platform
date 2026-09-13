// بازطراحی ۱۴۰۵/۰۶/۱۹ — فهرست محصولات برای صفحهٔ «ترکیب محصولات»، دقیقاً الگوی
// `/api/barcode-assign/queue`: به‌جای فهرست فرمول‌های نام‌دار، فهرست خودِ محصولات با
// وضعیت مشتق «ترکیب تعریف شده / نشده».
//
// 🔴 دسته‌های `isProducible = false` (مثل «مواد بسته‌بندی»، «ظروف برگشتی و تجهیزات»)
// اصلاً در این فهرست نمی‌آیند — تصمیم صریح سعید: «اونا نیازی به تولید و فراوری و
// بسته‌بندی مجدد ندارند». روی نام دسته هاردکد نشده، روی همین فلگ.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { RECIPE_INCLUDE } from '@/lib/production/recipe-include'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const q = (req.nextUrl.searchParams.get('q') ?? '').trim()

  const products = await db.product.findMany({
    where: {
      organizationId,
      isActive: true,
      category: { isProducible: true },
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' as const } },
              { sku: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      sku: true,
      unit: true,
      unitCode: true,
      recipeOutputs: { include: RECIPE_INCLUDE },
    },
    orderBy: { name: 'asc' },
  })

  const items = products.map((p) => {
    // یکتایی روی outputProductId تضمین می‌کند حداکثر یک ردیف باشد
    const recipe = p.recipeOutputs[0] ?? null
    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      unit: p.unit,
      unitCode: p.unitCode,
      hasComposition: recipe !== null,
      recipe,
    }
  })

  return NextResponse.json({ success: true, data: { items } })
}
