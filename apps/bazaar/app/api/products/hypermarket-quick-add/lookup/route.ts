// فاز ۱۴ (docs/bazaar/features/hypermarket-kalapix-lookup.md بند ۳، مراحل ۲-۳): اسکن یک
// بارکد در صفحهٔ /products/hypermarket-quick-add دو مرحله دارد — اول بررسی «قبلاً در همین
// سازمان ثبت شده؟» (ProductBarcode)، بعد اگر نبود، استعلام از کالاپیکس. این دو را در یک
// درخواست ترکیب می‌کند تا اسکن پشت‌سرهم کند نشود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidBarcode, normalizeBarcode } from '@atlas/persian-text'
import { lookupKalapixProduct } from '@/lib/kalapix-lookup'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const raw = req.nextUrl.searchParams.get('barcode') ?? ''
  const barcode = normalizeBarcode(raw)
  if (!isValidBarcode(barcode)) return jsonError('بارکد نامعتبر است (باید ۸ تا ۳۰ رقم باشد)', 400)

  const existing = await db.productBarcode.findFirst({
    where: { organizationId, barcode },
    include: { product: { select: { id: true, name: true } } },
  })
  if (existing) {
    return NextResponse.json({
      success: true,
      data: { status: 'duplicate' as const, barcode, product: existing.product },
    })
  }

  const result = await lookupKalapixProduct(barcode)
  if (!result.found) {
    return NextResponse.json({ success: true, data: { status: 'not_found' as const, barcode } })
  }

  return NextResponse.json({
    success: true,
    data: {
      status: 'found' as const,
      barcode,
      name: result.name || '',
      brandName: result.rawBrand || '',
      description: result.description || '',
    },
  })
}
