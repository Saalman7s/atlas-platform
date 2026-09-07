// فاز ۱۷ گام ۳ — جست‌وجوی کالا **همراه با بهای تمام‌شده و موجودی**، برای فرم سند تولید.
//
// 🔴 چرا یک مسیر جدا و نه افزودن این فیلدها به `/api/pos/product-search`:
// آن مسیر پشت `requireSession` است و **اپراتور صندوق** هم صدایش می‌زند. افزودن
// `currentUnitCost`/`purchasePrice` به آن یعنی بهای خرید کالاها از صفحهٔ فروش قابل
// دیدن می‌شد — دقیقاً همان چیزی که تلهٔ ۶-۸ سند منع کرده: «اپراتور صندوق نباید ببیند
// چه کسی چقدر آورده و کالا چند خریده شده».
//
// پس این مسیر پشت `requireAdmin` است و فقط همان فیلدهایی را برمی‌گرداند که فرم تولید
// لازم دارد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { normalizeBarcode } from '@atlas/persian-text'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const q = req.nextUrl.searchParams.get('q')?.trim() ?? ''
  if (q.length < 1) return NextResponse.json({ success: true, data: [] })

  const normalizedBarcode = normalizeBarcode(q)

  const items = await db.product.findMany({
    where: {
      organizationId,
      isActive: true,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        ...(normalizedBarcode
          ? [{ barcodes: { some: { barcode: { contains: normalizedBarcode } } } }]
          : []),
      ],
    },
    select: {
      id: true,
      name: true,
      sku: true,
      unit: true,
      unitCode: true,
      price: true,
      // «آخرین بهای تمام‌شدهٔ شناخته‌شده» و fallbackش — مبنای اسنپ‌شات بهای ورودی
      currentUnitCost: true,
      purchasePrice: true,
      // ⚠️ `trackInventory` باید بیاید: `stockQty = null` روی کالای بدون ردیابی یعنی
      // «موجودی معنا ندارد»، نه «موجودی صفر». فرم بدون این تفکیک، برای هر کالای
      // بدون ردیابی یک هشدار کمبود الکی نشان می‌داد.
      trackInventory: true,
      stockQty: true,
    },
    orderBy: { name: 'asc' },
    take: 50,
  })

  return NextResponse.json({ success: true, data: items })
}
