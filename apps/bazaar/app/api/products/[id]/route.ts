// Source: apps/etebar/app/api/expenses/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
// فاز ۲۷ کارت ۱۲ — PATCH: فیلدهای اطلاعات پایه، کد دستی، قاعدهٔ برگ، نوع کالا/خدمت
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode, normalizePersianText } from '@atlas/persian-text'
import { extendedProductApiSchema } from '../extended-schema'
import { assertLeafCategory } from '@/lib/categories/leaf.server'
import { validateItemCode } from '@/lib/products/validate-item-code'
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
  if (!existing) return jsonError('کالا یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = extendedProductApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // 🔴 Q1=الف: قاعدهٔ برگ — کالا فقط روی گروه‌های برگ (پیش از هر نوشتن)
  const leafError = await assertLeafCategory(organizationId, data.categoryId)
  if (leafError) return jsonError(leafError, 422)

  // Q11=ب: خدمت بی‌بارکد و بی‌موجودی
  const isService = data.type === 'SERVICE'
  if (isService && data.tracingMode && data.tracingMode !== 'NONE') {
    return jsonError('خدمت نمی‌تواند ردیابی داشته باشد؛ نوع ردیابی باید «بدون ردیابی» باشد', 422)
  }

  // Q35=الف: tracingMode فقط وقتی featureTracing روشن است قابل تغییر است
  // کارت ۳۲: ارسال همان مقدار فعلی (بدون تغییر) ⟶ بی‌اثر، نه ۴۰۹
  if (data.tracingMode && data.tracingMode !== 'NONE' && data.tracingMode !== existing.tracingMode) {
    const org = await db.organization.findUnique({
      where: { id: organizationId },
      select: { featureTracing: true },
    })
    if (!org?.featureTracing) {
      return jsonError('ردیابی موجودی برای این سازمان فعال نیست', 422)
    }
    // کارت ۱۸ هنوز تحویل داده نشده — باز کردن ردیابی از صفحهٔ پارتی‌ها انجام می‌شود،
    // نه اینجا؛ این کد حفاظ یکپارچگی است تا کارت ۱۸ شیپ شود.
    return jsonError('ردیابی این کالا از صفحهٔ پارتی‌ها روشن می‌شود', 409)
  }

  // Q6=ب: کد کالای دستی — پاک‌کردن (null) مجاز، تغییر باید منحصربه‌فرد باشد
  const itemCodeResult = validateItemCode(data.itemCode)
  if (!itemCodeResult.ok) return jsonError(itemCodeResult.error, 422)
  const incomingItemCode = itemCodeResult.itemCode || null
  if (incomingItemCode && incomingItemCode !== existing.itemCode) {
    const dup = await db.product.findFirst({
      where: { organizationId, itemCode: incomingItemCode, id: { not: id } },
      select: { itemCode: true },
    })
    if (dup) {
      return jsonError(`کد کالا «${incomingItemCode}» قبلاً ثبت شده است`, 409)
    }
  }

  // Q38=الف: واحد اصلی — ثبت جدید (یا تغییر) باید به واحد فعال اشاره کند
  // ویرایش: واحدی که از قبل روی کالا بوده می‌تواند غیرفعال شده باشد — مجاز، دست نزن.
  // انتخاب واحد تازه: باید فعال باشد.
  if (data.unitId && data.unitId !== existing.unitId) {
    const unit = await db.unit.findFirst({ where: { id: data.unitId, organizationId, isActive: true } })
    if (!unit) return jsonError('واحد اندازه‌گیری یافت نشد یا غیرفعال است', 422)
  }

  // Q38=الف: واحد فرعی — همان قاعدهٔ تغییر
  if (data.secondaryUnitId && data.secondaryUnitId !== existing.secondaryUnitId) {
    const secondaryUnit = await db.unit.findFirst({
      where: { id: data.secondaryUnitId, organizationId, isActive: true },
    })
    if (!secondaryUnit) return jsonError('واحد فرعی یافت نشد یا غیرفعال است', 422)
  }

  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): تأمین‌کننده روی کالا اختیاری شد
  if (data.supplierId) {
    const supplier = await db.supplier.findFirst({ where: { id: data.supplierId, organizationId } })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)
  }

  // Q11=ب: خدمت — override مقادیر موجودی و بارکد
  const effectiveBarcodes = isService
    ? []
    : Array.from(new Set(data.barcodes.map((b) => normalizeBarcode(b))))
  const effectiveTrackInventory = isService ? false : data.trackInventory
  const effectiveStockQty = isService ? null : data.trackInventory ? data.stockQty : null
  const effectiveIsAvailable = effectiveTrackInventory ? true : data.isAvailable

  // پیش‌بررسی تکراری بودن بارکد (فقط نزد سایر محصولات، نه خودِ این محصول)
  if (effectiveBarcodes.length > 0) {
    const conflicting = await db.productBarcode.findMany({
      where: { organizationId, barcode: { in: effectiveBarcodes }, productId: { not: id } },
      select: { barcode: true },
    })
    if (conflicting.length > 0) {
      const list = conflicting.map((c) => c.barcode).join('، ')
      return jsonError(`بارکد ${list} قبلاً برای این سازمان ثبت شده است`, 409)
    }
  }

  const nameNormalized = normalizePersianText(data.name)
  const duplicateName = await db.product.findFirst({
    where: { organizationId, nameNormalized, isActive: true, id: { not: id } },
    select: { name: true },
  })
  if (duplicateName) {
    return jsonError(`کالایی با نام «${duplicateName.name}» قبلاً ثبت شده است`, 409)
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
          trackInventory: effectiveTrackInventory,
          stockQty: effectiveStockQty,
          isAvailable: effectiveIsAvailable,
          noBarcode: isService,
          // ─── فیلدهای کارت ۱۲ ────────────────────────────────────────────────
          type: data.type,
          itemCode: incomingItemCode,
          // کارت ۳۲: فیلدهای nullable/optional — حذف‌نشده (undefined) ⟶ مقدار موجود حفظ می‌شود
          taxRatePercent: data.taxRatePercent !== undefined ? (data.taxRatePercent ?? null) : existing.taxRatePercent,
          isTaxExempt: data.isTaxExempt !== undefined ? (data.isTaxExempt ?? null) : existing.isTaxExempt,
          moadianItemId: data.moadianItemId !== undefined ? (data.moadianItemId || null) : existing.moadianItemId,
          imageKey: data.imageKey !== undefined ? (data.imageKey || null) : existing.imageKey,
          minStockQty: data.minStockQty !== undefined ? (data.minStockQty ?? null) : existing.minStockQty,
          note: data.note !== undefined ? (data.note || null) : existing.note,
          shelfLifeDays: data.shelfLifeDays !== undefined ? (data.shelfLifeDays ?? null) : existing.shelfLifeDays,
          // 🔴 کارت ۳۲ — حذف tracingMode ⟶ مقدار موجود حفظ می‌شود (نه 'NONE')
          tracingMode: data.tracingMode !== undefined ? (data.tracingMode ?? 'NONE') : existing.tracingMode,
          unitId: data.unitId !== undefined ? (data.unitId ?? null) : existing.unitId,
          secondaryUnitId: data.secondaryUnitId !== undefined ? (data.secondaryUnitId ?? null) : existing.secondaryUnitId,
          secondaryUnitFactor: data.secondaryUnitFactor !== undefined ? (data.secondaryUnitFactor ?? null) : existing.secondaryUnitFactor,
          ...(effectiveBarcodes.length > 0
            ? { barcodes: { create: effectiveBarcodes.map((barcode) => ({ organizationId, barcode, kind: 'UNIT' as const })) } }
            : {}),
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
      // @@unique([organizationId, itemCode])
      if ((error.meta?.target as string[] | undefined)?.includes('itemCode')) {
        return jsonError('کد کالا قبلاً برای این سازمان ثبت شده است', 409)
      }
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
  if (!existing) return jsonError('کالا یافت نشد', 404)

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
