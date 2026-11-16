// فاز ۲۷ کارت ۲۴ (Q34=الف) — روشن‌کردن ردیابی روی یک کالا.
//
// POST /api/batches/open-tracing { productId, mode: 'BATCH' | 'SERIAL' }
//   → { success, data: { batchId, qty } }
//
// همان لحظه‌ای که کل موجودی فعلی کالا به پارتی «نامعلوم (اولیه)» تبدیل می‌شود.
// 🔴 کل منطقش در `lib/inventory/open-tracing.server.ts` (کارت ۱۸) است و این‌جا
// دوباره نوشته نمی‌شود — این فایل فقط دسترسی، اعتبارسنجی ورودی و ترجمهٔ خطاها به
// کد HTTP فارسی است. مخصوصاً «هیچ StockMove نوشته نمی‌شود» تصمیم کارت ۱۸ است.
//
// 🔴 برخلاف مسیرهای خواندنِ این پوشه، این‌جا `featureTracing` **گیت است**: نوشتن
// بدون کلید روشن یعنی ساختن داده‌ای که فروشگاه نخواسته. همان پیام و همان کد
// `app/api/products/route.ts` (۴۲۲) تکرار می‌شود تا اپراتور دو متن متفاوت نبیند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import {
  OpenTracingProductNotFoundError,
  SerialOpeningQuantityInvalidError,
  TracingAlreadyOpenedError,
  openTracingForProduct,
  type OpenableTracingMode,
} from '@/lib/inventory/open-tracing.server'

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: { productId?: unknown; mode?: unknown }
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const productId = typeof body.productId === 'string' ? body.productId.trim() : ''
  if (!productId) return jsonError('کالا مشخص نشده است', 400)

  const mode = body.mode
  if (mode !== 'BATCH' && mode !== 'SERIAL') {
    return jsonError('نوع ردیابی باید «پارتی» یا «سریال» باشد', 422)
  }

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureTracing: true },
  })
  if (!org?.featureTracing) {
    return jsonError('ردیابی موجودی برای این سازمان فعال نیست', 422)
  }

  // Q11=ب: خدمت نه موجودی دارد نه پارتی — همان پیام مسیر کالا.
  const product = await db.product.findFirst({
    where: { id: productId, organizationId },
    select: { type: true },
  })
  if (!product) return jsonError('کالا یافت نشد', 404)
  if (product.type === 'SERVICE') {
    return jsonError('خدمت نمی‌تواند ردیابی داشته باشد', 422)
  }

  try {
    const result = await db.$transaction((tx) =>
      openTracingForProduct(tx, {
        organizationId,
        productId,
        mode: mode as OpenableTracingMode,
        createdById: user.id,
      }),
    )
    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof OpenTracingProductNotFoundError) {
      return jsonError('کالا یافت نشد', 404)
    }
    if (err instanceof TracingAlreadyOpenedError) {
      return jsonError('ردیابی این کالا از قبل روشن شده است', 409)
    }
    if (err instanceof SerialOpeningQuantityInvalidError) {
      return jsonError(
        `برای شروع حالت سریال، موجودی فعلی کالا باید صفر یا یک باشد (اکنون ${err.stockQty.toLocaleString('fa-IR')})`,
        422,
      )
    }
    throw err
  }
}
