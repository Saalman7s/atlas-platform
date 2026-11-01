// Source: apps/etebar/app/api/expenses/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode, normalizePersianText } from '@atlas/persian-text'
import { productApiSchema } from '../../../(protected)/products/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.product.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('محصول یافت نشد', 404)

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

  // پیش‌بررسی تکراری بودن نزد سایر محصولات همین سازمان (به‌جز خود این محصول)
  const conflicting = await db.productBarcode.findMany({
    where: { organizationId, barcode: { in: barcodes }, productId: { not: id } },
    select: { barcode: true },
  })
  if (conflicting.length > 0) {
    const list = conflicting.map((c) => c.barcode).join('، ')
    return jsonError(`بارکد ${list} قبلاً برای این سازمان ثبت شده است`, 409)
  }

  const duplicateName = await db.product.findFirst({
    where: { organizationId, nameNormalized, isActive: true, id: { not: id } },
    select: { name: true },
  })
  if (duplicateName) {
    return jsonError(`کالایی با نام «${duplicateName.name}» قبلاً ثبت شده است`, 409)
  }

  const category = await db.category.findFirst({ where: { id: data.categoryId, organizationId } })
  if (!category) return jsonError('دسته‌بندی یافت نشد', 422)
  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): فرم ویرایش دیگر supplierId نمی‌فرستد — نبودش یعنی «تأمین‌کنندهٔ
  // فعلی دست نخورد»، نه «تأمین‌کننده را پاک کن». فقط وقتی مقدار فرستاده شده مرز سازمانی
  // چک می‌شود و در data تغییر وارد می‌شود.
  if (data.supplierId) {
    const supplier = await db.supplier.findFirst({ where: { id: data.supplierId, organizationId } })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)
  }

  try {
    const product = await db.$transaction(async (tx) => {
      // فقط بارکدهای UNIT مال این فرم‌اند — PACK/LOCAL را /barcode-assign مدیریت می‌کند
      await tx.productBarcode.deleteMany({ where: { productId: id, kind: 'UNIT' } })
      return tx.product.update({
        where: { id },
        data: {
          name: data.name,
          nameNormalized,
          price: data.price,
          categoryId: data.categoryId,
          ...(data.supplierId ? { supplierId: data.supplierId } : {}),
          discountPercent: data.discountPercent,
          brandName: data.brandName || null,
          unit: data.unit || null,
          unitCode: data.unitCode || null,
          trackInventory: data.trackInventory,
          stockQty: data.trackInventory ? data.stockQty : null,
          isAvailable: data.trackInventory ? true : data.isAvailable,
          barcodes: { create: barcodes.map((barcode) => ({ organizationId, barcode, kind: 'UNIT' as const })) },
        },
        include: {
          barcodes: true,
          category: { select: { id: true, name: true } },
          supplier: { select: { id: true, name: true } },
        },
      })
    })
    return NextResponse.json({ success: true, data: product })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('یکی از بارکدها تکراری است و قبلاً برای این سازمان ثبت شده است', 409)
    }
    throw error
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.product.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('محصول یافت نشد', 404)

  // خود محصول soft delete می‌شود (قابل‌بازگشت، مثل بقیهٔ مدل‌های پلتفرم)، ولی بارکدهایش
  // hard delete می‌شوند. دلیل: قید @@unique([organizationId, barcode]) در سطح دیتابیس مطلق
  // است و به isActive کاری ندارد. اگر ردیف بارکد باقی می‌ماند، آن بارکد برای همیشه
  // غیرقابل‌استفاده می‌شد در حالی که محصولش در هیچ لیستی دیده نمی‌شود (GET فیلتر
  // isActive:true دارد) — یعنی «این بارکد قبلاً ثبت شده» برای محصولی که کاربر نمی‌بیند.
  await db.$transaction(async (tx) => {
    await tx.productBarcode.deleteMany({ where: { productId: id } })
    await tx.product.update({ where: { id }, data: { isActive: false } })
  })
  return NextResponse.json({ success: true })
}
