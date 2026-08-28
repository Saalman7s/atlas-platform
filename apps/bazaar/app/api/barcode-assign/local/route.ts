// بارکد محلی = SKU همان کالا، به‌صورت Code128 (پیوست ۱-۴ در docs/bazaar/PHASE2.md).
// هر کالا از قبل SKU دارد (در همهٔ مسیرهای ساخت تولید می‌شود)، پس اینجا کد تازه‌ای
// ساخته نمی‌شود — فقط یک ردیف ProductBarcode با kind=LOCAL و barcode=sku اضافه می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../products/_helpers'

const bodySchema = z.object({
  productId: z.string().min(1),
  label: z.string().trim().optional(),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const product = await db.product.findFirst({
    where: { id: data.productId, organizationId },
    include: { barcodes: true },
  })
  if (!product) return jsonError('محصول یافت نشد', 404)

  // idempotent: اگر قبلاً بارکد محلی برای همین کالا ساخته شده، همان را برگردان
  const existingLocal = product.barcodes.find((b) => b.kind === 'LOCAL')
  if (existingLocal) {
    return NextResponse.json({ success: true, data: product })
  }

  try {
    await db.productBarcode.create({
      data: {
        organizationId,
        productId: data.productId,
        barcode: product.sku,
        kind: 'LOCAL',
        packQty: 1,
        label: data.label || null,
      },
    })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('بارکدی برابر با SKU این کالا از قبل ثبت شده است', 409)
    }
    throw error
  }

  const updated = await db.product.findUniqueOrThrow({
    where: { id: data.productId },
    include: { barcodes: { orderBy: { createdAt: 'asc' } } },
  })
  return NextResponse.json({ success: true, data: updated }, { status: 201 })
}
