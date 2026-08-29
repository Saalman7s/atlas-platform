// فاز ۱۴ (docs/bazaar/features/hypermarket-kalapix-lookup.md بند ۴): اتصال سرور-به-سرور
// بازار → کالاپیکس. به هیچ فایلی در apps/kalapix یا services/kalapix-api دست نمی‌زند —
// فقط از GET /api/v1/products/:barcode موجود آن می‌خواند.
import { NextRequest, NextResponse } from 'next/server'
import { isValidBarcode, normalizeBarcode } from '@atlas/persian-text'
import { lookupKalapixProduct } from '@/lib/kalapix-lookup'
import { jsonError, requireSession } from '../../products/_helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const raw = req.nextUrl.searchParams.get('barcode') ?? ''
  const barcode = normalizeBarcode(raw)
  if (!isValidBarcode(barcode)) return jsonError('بارکد نامعتبر است', 400)

  // ۴۰۴ نه خطا — بخشی طبیعی از جریان است (بند ۴)؛ همیشه ۲۰۰ با found:false/true برمی‌گردد
  const result = await lookupKalapixProduct(barcode)
  return NextResponse.json({
    success: true,
    data: {
      found: result.found,
      name: result.name || undefined,
      rawBrand: result.rawBrand || undefined,
      description: result.description || undefined,
    },
  })
}
