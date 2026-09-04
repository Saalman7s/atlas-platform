// بارکد محلی — فاز ۴ بند ۳ (docs/bazaar/features/suppliers-and-settlement.md). تصمیم قبلی
// («بارکد محلی = SKU روی Code128») باطل شد: SKU حالا فارسی است و Code128 فقط ASCII را
// رمزگذاری می‌کند. فرمت جدید: EAN-13 فقط عددی با پیشوند ۲ (GS1 مصرف داخلی)، مستقل از SKU.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { generateLocalBarcode } from '@/lib/barcode/ean13'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

const bodySchema = z.object({
  productId: z.string().min(1),
  label: z.string().trim().optional(),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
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
    await db.$transaction(async (tx) => {
      const barcode = await generateLocalBarcode(tx, organizationId, product.categoryId)
      await tx.productBarcode.create({
        data: {
          organizationId,
          productId: data.productId,
          barcode,
          kind: 'LOCAL',
          packQty: 1,
          label: data.label || null,
        },
      })
    })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('این بارکد محلی از قبل ثبت شده است — دوباره تلاش کنید', 409)
    }
    throw error
  }

  const updated = await db.product.findUniqueOrThrow({
    where: { id: data.productId },
    include: { barcodes: { orderBy: { createdAt: 'asc' } } },
  })
  return NextResponse.json({ success: true, data: updated }, { status: 201 })
}
