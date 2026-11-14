// جستجوی محصول با بارکد برای صفحهٔ POS — بارکد فیزیکی/تایپی با normalizeBarcode یکدست می‌شود
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode } from '@atlas/persian-text'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { resolveEffectiveDiscount } from '@/lib/pricing/resolve-effective-discount'
import { getOrgCampaigns } from '@/lib/pricing/active-campaigns.server'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const raw = req.nextUrl.searchParams.get('barcode')
  if (!raw?.trim()) return jsonError('بارکد الزامی است', 400)

  const barcode = normalizeBarcode(raw)

  const [match, campaigns] = await Promise.all([
    db.productBarcode.findFirst({
      where: { organizationId, barcode },
      include: { product: { include: { category: { select: { discountPercent: true, path: true } } } } },
    }),
    getOrgCampaigns(organizationId),
  ])

  if (!match || !match.product.isActive) {
    return jsonError(`کالایی با بارکد «${raw}» یافت نشد`, 404)
  }

  // پیش‌نمایش سبد — منبع حقیقت مبلغی همان resolveEffectiveDiscount سمت ثبت فاکتور است؛
  // این‌جا فقط درصد مؤثر برای نمایش/جمع سبد برمی‌گردد (docs/bazaar/features/price-campaigns.md)
  const discount = resolveEffectiveDiscount({
    productPrice: match.product.price,
    productDiscountPercent: match.product.discountPercent,
    categoryId: match.product.categoryId,
    categoryPath: match.product.category.path,
    categoryDiscountPercent: match.product.category.discountPercent ?? 0, // card 27: until card 06's fold
    campaigns,
  })

  return NextResponse.json({
    success: true,
    data: {
      productId: match.product.id,
      name: match.product.name,
      sku: match.product.sku,
      price: match.product.price,
      unit: match.product.unit,
      discountPercent: discount.effectivePercent,
      barcodeScanned: match.barcode,
      // بارکد LOCAL دقیقاً مثل UNIT رفتار می‌کند (packQty=1 برای هر دو)؛ فقط PACK تعداد واقعی دارد
      packQty: match.packQty,
    },
  })
}
