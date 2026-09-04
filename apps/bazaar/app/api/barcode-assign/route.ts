// Source: apps/bazaar/app/api/products/route.ts (الگوی POST تراکنشی + پیام خطای تکراری روشن)
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isValidBarcode, normalizeBarcode } from '@atlas/persian-text'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

const bodySchema = z
  .object({
    productId: z.string().min(1),
    barcode: z.string().refine((v) => isValidBarcode(v), 'بارکد نامعتبر است (باید ۸ تا ۳۰ رقم باشد)'),
    kind: z.enum(['UNIT', 'PACK']),
    packQty: z.number().int().min(1).optional(),
    label: z.string().trim().optional(),
  })
  .refine((data) => data.kind !== 'PACK' || (data.packQty ?? 0) >= 1, {
    message: 'برای بارکد جعبه، تعداد داخل بسته الزامی است',
    path: ['packQty'],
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

  const product = await db.product.findFirst({ where: { id: data.productId, organizationId } })
  if (!product) return jsonError('محصول یافت نشد', 404)

  const barcode = normalizeBarcode(data.barcode)

  // پیام خطای دقیق‌تر از P2002 خام: نام همان کالایی که این بارکد مال اوست
  const existing = await db.productBarcode.findFirst({
    where: { organizationId, barcode },
    include: { product: { select: { name: true } } },
  })
  if (existing) {
    return jsonError(`این بارکد قبلاً برای «${existing.product.name}» ثبت شده است`, 409)
  }

  try {
    await db.productBarcode.create({
      data: {
        organizationId,
        productId: data.productId,
        barcode,
        kind: data.kind,
        packQty: data.kind === 'PACK' ? (data.packQty ?? 1) : 1,
        label: data.label || null,
      },
    })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('این بارکد همین الان توسط کالای دیگری ثبت شد', 409)
    }
    throw error
  }

  const updated = await db.product.findUniqueOrThrow({
    where: { id: data.productId },
    include: { barcodes: { orderBy: { createdAt: 'asc' } } },
  })

  return NextResponse.json({ success: true, data: updated }, { status: 201 })
}
