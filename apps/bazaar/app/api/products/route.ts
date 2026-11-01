// Source: apps/etebar/app/api/credits/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode, normalizePersianText } from '@atlas/persian-text'
import { generateSku } from '@/lib/generate-sku'
import { productApiSchema } from '../../(protected)/products/lib/validation'
import { getOrgFilter, jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const search = sp.get('search')?.trim() ?? ''

  const where = {
    isActive: true,
    organizationId,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { barcodes: { some: { barcode: { contains: normalizeBarcode(search) } } } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      include: {
        barcodes: { orderBy: { createdAt: 'asc' } },
        category: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  // مرز چندمستأجری: organizationId همیشه از سشن می‌آید، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = productApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const barcodes = Array.from(new Set(data.barcodes.map((b) => normalizeBarcode(b))))
  const nameNormalized = normalizePersianText(data.name)

  // پیش‌بررسی تکراری بودن — پیام دقیق‌تر از خطای P2002 خام می‌دهد
  const existing = await db.productBarcode.findMany({
    where: { organizationId, barcode: { in: barcodes } },
    select: { barcode: true },
  })
  if (existing.length > 0) {
    const list = existing.map((e) => e.barcode).join('، ')
    return jsonError(`بارکد ${list} قبلاً برای این سازمان ثبت شده است`, 409)
  }

  const duplicateName = await db.product.findFirst({
    where: { organizationId, nameNormalized, isActive: true },
    select: { name: true },
  })
  if (duplicateName) {
    return jsonError(`کالایی با نام «${duplicateName.name}» قبلاً ثبت شده است`, 409)
  }

  const category = await db.category.findFirst({ where: { id: data.categoryId, organizationId } })
  if (!category) return jsonError('دسته‌بندی یافت نشد', 422)
  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): تأمین‌کننده روی کالا اختیاری شد — فرم دیگر این فیلد را
  // نمی‌فرستد، ولی اگر کلاینتی (import، hypermarket-quick-add و مشابه) یکی بفرستد،
  // مرز سازمانی‌اش همچنان چک می‌شود؛ نبودش یعنی کالا بدون تأمین‌کننده ساخته می‌شود.
  if (data.supplierId) {
    const supplier = await db.supplier.findFirst({ where: { id: data.supplierId, organizationId } })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)
  }

  try {
    const product = await db.$transaction(async (tx) => {
      const { sku, skuSeq } = await generateSku(tx, organizationId, data.categoryId)
      return tx.product.create({
        data: {
          organizationId,
          name: data.name,
          nameNormalized,
          sku,
          skuSeq,
          price: data.price,
          categoryId: data.categoryId,
          supplierId: data.supplierId ?? null,
          discountPercent: data.discountPercent,
          brandName: data.brandName || null,
          unit: data.unit || null,
          unitCode: data.unitCode || null,
          trackInventory: data.trackInventory,
          stockQty: data.trackInventory ? data.stockQty : null,
          isAvailable: data.trackInventory ? true : data.isAvailable,
          barcodes: { create: barcodes.map((barcode) => ({ organizationId, barcode })) },
        },
        include: {
          barcodes: true,
          category: { select: { id: true, name: true } },
          supplier: { select: { id: true, name: true } },
        },
      })
    })
    return NextResponse.json({ success: true, data: product }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('یکی از بارکدها تکراری است و قبلاً برای این سازمان ثبت شده است', 409)
    }
    throw error
  }
}
