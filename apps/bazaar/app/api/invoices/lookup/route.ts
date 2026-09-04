// جستجوی محصول با بارکد برای صفحهٔ POS — بارکد فیزیکی/تایپی با normalizeBarcode یکدست می‌شود
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode } from '@atlas/persian-text'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { resolveItemDiscountPercent } from '@/lib/pricing/compute-sponsor-split'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const raw = req.nextUrl.searchParams.get('barcode')
  if (!raw?.trim()) return jsonError('بارکد الزامی است', 400)

  const barcode = normalizeBarcode(raw)

  const match = await db.productBarcode.findFirst({
    where: { organizationId, barcode },
    include: { product: { include: { category: { select: { discountPercent: true } } } } },
  })

  if (!match || !match.product.isActive) {
    return jsonError(`محصولی با بارکد «${raw}» یافت نشد`, 404)
  }

  return NextResponse.json({
    success: true,
    data: {
      productId: match.product.id,
      name: match.product.name,
      sku: match.product.sku,
      price: match.product.price,
      unit: match.product.unit,
      // ترتیب حل‌شدن: درصد خودِ محصول اگر تنظیم شده، وگرنه درصد دستهٔ آن (پیوست ۱ بند ۱-۲)
      discountPercent: resolveItemDiscountPercent(match.product.discountPercent, match.product.category.discountPercent),
      barcodeScanned: match.barcode,
      // بارکد LOCAL دقیقاً مثل UNIT رفتار می‌کند (packQty=1 برای هر دو)؛ فقط PACK تعداد واقعی دارد
      packQty: match.packQty,
    },
  })
}
