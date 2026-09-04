// برای صفحهٔ چاپ برچسب (/barcode-assign/print) — نام، قیمت و بارکدهای هر کالای انتخاب‌شده
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const idsParam = req.nextUrl.searchParams.get('ids')?.trim() ?? ''
  const ids = idsParam.split(',').map((s) => s.trim()).filter(Boolean)
  if (ids.length === 0) return NextResponse.json({ success: true, data: [] })

  const products = await db.product.findMany({
    where: { id: { in: ids }, organizationId },
    select: {
      id: true,
      name: true,
      sku: true,
      price: true,
      barcodes: { select: { id: true, barcode: true, kind: true, label: true }, orderBy: { createdAt: 'asc' } },
    },
  })

  return NextResponse.json({ success: true, data: products })
}
