// Source: apps/bazaar/app/api/products/route.ts (الگوی GET با محدودهٔ سازمان + جست‌وجو)
// صف بارکدزنی مشتق است، نه ذخیره‌شده: noBarcode=false و هیچ ردیف barcodes ندارد
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizePersianText } from '@atlas/persian-text'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const search = req.nextUrl.searchParams.get('search')?.trim() ?? ''

  const items = await db.product.findMany({
    where: {
      organizationId,
      isActive: true,
      noBarcode: false,
      barcodes: { none: {} },
      ...(search ? { nameNormalized: { contains: normalizePersianText(search), mode: 'insensitive' } } : {}),
    },
    select: { id: true, name: true, sku: true, price: true, unit: true, purchasePrice: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
    take: 200,
  })

  return NextResponse.json({ success: true, data: items })
}
