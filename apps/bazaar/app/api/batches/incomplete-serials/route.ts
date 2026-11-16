// فاز ۲۷ کارت ۲۴ (Q30-ب / Q36=الف) — فهرست «سریال‌های ناتمام».
//
// GET /api/batches/incomplete-serials[?search=&limit=]
//   → { success, data: { items: [...] } }
//
// چه ردیفی «ناتمام» است: پارتیِ `kind = SERIAL` و `isUnknown = true` که **دست‌کم
// یک قلم فاکتور فروش** به آن ارجاع دارد — یعنی همان ردیفی که کارت ۲۰ در لحظهٔ فروش
// با یک `batchNo` جانشین ساخته، چون صندوق‌دار سریال را نداشت (A8 پک).
//
// 🔴 شرط `invoiceItems: { some: {} }` تصادفی نیست: پارتی «نامعلوم (اولیه)» کارت ۱۸
// هم `isUnknown = true` است و روی کالای سریالی `kind = SERIAL` دارد. آن ردیف یک
// *طبقه‌بندی موجودی* است، نه یک سریال فراموش‌شده در یک فروش؛ اگر این‌جا می‌آمد،
// مدیر برای موجودی افتتاحیهٔ کل فروشگاه از او سریال خواسته می‌شد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  // Q36=الف «تکمیل فقط توسط مدیر» — خودِ فهرست هم کنار «دفتر مغایرت» زیر منوی
  // انبار می‌نشیند و همان گیت را دارد.
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const search = sp.get('search')?.trim() ?? ''
  const limit = Math.min(500, Math.max(1, parseInt(sp.get('limit') ?? '200')))

  const rows = await db.productBatch.findMany({
    where: {
      organizationId,
      kind: 'SERIAL',
      isUnknown: true,
      invoiceItems: { some: {} },
      ...(search
        ? { product: { name: { contains: search, mode: 'insensitive' as const } } }
        : {}),
    },
    select: {
      id: true,
      batchNo: true,
      qty: true,
      note: true,
      createdAt: true,
      product: { select: { id: true, name: true, unit: true, unitCode: true } },
      invoiceItems: {
        select: {
          id: true,
          productName: true,
          qty: true,
          invoice: { select: { id: true, number: true, createdAt: true, confirmedAt: true } },
        },
        orderBy: { id: 'asc' },
        take: 1,
      },
    },
    // قدیمی‌ترین اول: سریالی که از هفتهٔ پیش ناتمام مانده مهم‌تر از فروش امروز است.
    orderBy: [{ createdAt: 'asc' }],
    take: limit,
  })

  const items = rows.map((b) => {
    const line = b.invoiceItems[0]
    return {
      id: b.id,
      placeholderBatchNo: b.batchNo,
      qty: b.qty,
      note: b.note,
      createdAt: b.createdAt,
      product: b.product,
      invoiceItemId: line?.id ?? null,
      productNameAtSale: line?.productName ?? b.product.name,
      invoiceId: line?.invoice.id ?? null,
      invoiceNumber: line?.invoice.number ?? null,
      // تاریخ فروش = لحظهٔ قطعی‌شدن فاکتور اگر هست، وگرنه لحظهٔ ساخت آن
      soldAt: line?.invoice.confirmedAt ?? line?.invoice.createdAt ?? b.createdAt,
    }
  })

  return NextResponse.json({ success: true, data: { items } })
}
