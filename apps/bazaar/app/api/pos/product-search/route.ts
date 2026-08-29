// Source: apps/bazaar/app/api/products/route.ts (الگوی GET با محدودهٔ سازمان + جست‌وجو)
// جست‌وجوی نام برای کالاهای noBarcode=true — برای افزودن به سبد /pos بدون اسکن بارکد
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../products/_helpers'
import { resolveItemDiscountPercent } from '@/lib/pricing/compute-sponsor-split'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const q = req.nextUrl.searchParams.get('q')?.trim() ?? ''
  if (q.length < 1) return NextResponse.json({ success: true, data: [] })

  const items = await db.product.findMany({
    where: {
      organizationId,
      isActive: true,
      noBarcode: true,
      name: { contains: q, mode: 'insensitive' },
    },
    select: {
      id: true,
      name: true,
      sku: true,
      price: true,
      unit: true,
      discountPercent: true,
      category: { select: { discountPercent: true } },
    },
    orderBy: { name: 'asc' },
    take: 10,
  })

  const data = items.map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    price: item.price,
    unit: item.unit,
    discountPercent: resolveItemDiscountPercent(item.discountPercent, item.category.discountPercent),
  }))

  return NextResponse.json({ success: true, data })
}
