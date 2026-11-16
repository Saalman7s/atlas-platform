// Source: apps/etebar/app/api/credits/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
// فاز ۲۷ کارت ۱۲ — API کالا: فیلدهای اطلاعات پایه، کد دستی، قاعدهٔ برگ، نوع کالا/خدمت
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeBarcode, normalizePersianText } from '@atlas/persian-text'
import { generateSku } from '@/lib/generate-sku'
import { resolveCodingAncestor } from '@/lib/products/resolve-coding-ancestor.server'
import { validateItemCode } from '@/lib/products/validate-item-code'
import { assertLeafCategory } from '@/lib/categories/leaf.server'
import { resolveInheritedCategorySettings } from '@/lib/pricing/resolve-pricing.server'
import { classifyBatch } from '@/lib/tracking/expiry'
import { extendedProductApiSchema } from './extended-schema'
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

  // تنظیمات ارثی به‌ازای هر دسته (card 06) — یک‌بار per دسته، نه per کالا
  // برای رندر «ارثی» بدون درخواست دوم از کارت ۱۳، و حداقل موجودی مؤثر برای نشان هشدار
  const uniqueCategoryIds = [...new Set(items.map((i) => i.categoryId))]
  const inheritedEntries = await Promise.all(
    uniqueCategoryIds.map(async (cid) => {
      const settings = await resolveInheritedCategorySettings(organizationId, cid)
      return [cid, settings] as const
    }),
  )
  const inheritedMap = new Map(inheritedEntries)

  // فاز ۲۷ کارت ۱۸ addendum (BZR-M32): دو شمارش نشان ردیابی کارت ۱۳ —
  // nearExpiryBatchCount و unknownBatchCount. Q35=الف: کلید خاموش ⟹ هر دو صفر و
  // حتی یک کوئری روی ProductBatch هم زده نمی‌شود. کلید روشن ⟹ یک SELECT سبک برای
  // تنظیمات سازمان + یک کوئری تخت روی ProductBatch برای کل صفحه (نه per-کالا، بدون
  // N+1)، گروه‌بندی در حافظه با همان `classifyBatch` خالصی که کارت ۰۹ تست کرده —
  // عمداً بدون بازنویسی حساب روز-تقویمی تهران به SQL، که یک راه تازه برای غلط‌کردن
  // همان مرز می‌بود.
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureTracing: true, expiryWarnDays: true },
  })
  const featureTracing = org?.featureTracing ?? false

  const nearExpiryCountByProduct = new Map<string, number>()
  const unknownCountByProduct = new Map<string, number>()

  if (featureTracing && items.length > 0) {
    const expiryWarnDays = org?.expiryWarnDays ?? 30
    const now = new Date()
    const batches = await db.productBatch.findMany({
      where: { organizationId, productId: { in: items.map((i) => i.id) }, qty: { gt: 0 } },
      select: { productId: true, expiresAt: true, isUnknown: true },
    })
    for (const batch of batches) {
      if (batch.isUnknown) {
        unknownCountByProduct.set(batch.productId, (unknownCountByProduct.get(batch.productId) ?? 0) + 1)
      }
      if (classifyBatch({ expiresAt: batch.expiresAt, now, warnDays: expiryWarnDays }) === 'NEAR_EXPIRY') {
        nearExpiryCountByProduct.set(batch.productId, (nearExpiryCountByProduct.get(batch.productId) ?? 0) + 1)
      }
    }
  }

  const enrichedItems = items.map((item) => {
    const inherited = inheritedMap.get(item.categoryId) ?? null
    return {
      ...item,
      inherited,
      effectiveMinStockQty: item.minStockQty ?? inherited?.minStockQty ?? null,
      nearExpiryBatchCount: featureTracing ? (nearExpiryCountByProduct.get(item.id) ?? 0) : 0,
      unknownBatchCount: featureTracing ? (unknownCountByProduct.get(item.id) ?? 0) : 0,
    }
  })

  return NextResponse.json({
    success: true,
    data: {
      items: enrichedItems,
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
  if (data.tracingMode && data.tracingMode !== 'NONE') {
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

  // Q6=ب: کد کالای دستی
  const itemCodeResult = validateItemCode(data.itemCode)
  if (!itemCodeResult.ok) return jsonError(itemCodeResult.error, 422)
  if (itemCodeResult.itemCode) {
    const existingCode = await db.product.findFirst({
      where: { organizationId, itemCode: itemCodeResult.itemCode },
      select: { itemCode: true },
    })
    if (existingCode) {
      return jsonError(`کد کالا «${itemCodeResult.itemCode}» قبلاً ثبت شده است`, 409)
    }
  }

  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): تأمین‌کننده روی کالا اختیاری شد
  if (data.supplierId) {
    const supplier = await db.supplier.findFirst({ where: { id: data.supplierId, organizationId } })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)
  }

  // Q38=الف: واحد اصلی — ثبت جدید باید به واحد فعال اشاره کند
  if (data.unitId) {
    const unit = await db.unit.findFirst({ where: { id: data.unitId, organizationId, isActive: true } })
    if (!unit) return jsonError('واحد اندازه‌گیری یافت نشد یا غیرفعال است', 422)
  }

  // Q38=الف: واحد فرعی
  if (data.secondaryUnitId) {
    const secondaryUnit = await db.unit.findFirst({
      where: { id: data.secondaryUnitId, organizationId, isActive: true },
    })
    if (!secondaryUnit) return jsonError('واحد فرعی یافت نشد یا غیرفعال است', 422)
  }

  // SERVICE overrides (قبل از بررسی تکراری بودن بارکد)
  const effectiveBarcodes = isService
    ? []
    : Array.from(new Set(data.barcodes.map((b) => normalizeBarcode(b))))
  const effectiveTrackInventory = isService ? false : data.trackInventory
  const effectiveStockQty = isService ? null : data.trackInventory ? data.stockQty : null
  const effectiveIsAvailable = effectiveTrackInventory ? true : data.isAvailable

  // پیش‌بررسی تکراری بودن بارکد
  if (effectiveBarcodes.length > 0) {
    const existing = await db.productBarcode.findMany({
      where: { organizationId, barcode: { in: effectiveBarcodes } },
      select: { barcode: true },
    })
    if (existing.length > 0) {
      const list = existing.map((e) => e.barcode).join('، ')
      return jsonError(`بارکد ${list} قبلاً برای این سازمان ثبت شده است`, 409)
    }
  }

  const nameNormalized = normalizePersianText(data.name)
  const duplicateName = await db.product.findFirst({
    where: { organizationId, nameNormalized, isActive: true },
    select: { name: true },
  })
  if (duplicateName) {
    return jsonError(`کالایی با نام «${duplicateName.name}» قبلاً ثبت شده است`, 409)
  }

  // Q6=الف: SKU از نیای کددار می‌آید، نه دستهٔ خودِ کالا (قبل از تراکنش، تا 422 بدهیم نه 500)
  const coding = await resolveCodingAncestor(organizationId, data.categoryId)
  if (!coding.skuPrefix.ok) return jsonError(coding.skuPrefix.error, 422)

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
          trackInventory: effectiveTrackInventory,
          stockQty: effectiveStockQty,
          isAvailable: effectiveIsAvailable,
          noBarcode: isService,
          // ─── فیلدهای کارت ۱۲ ────────────────────────────────────────────────
          type: data.type,
          itemCode: itemCodeResult.itemCode || null,
          taxRatePercent: data.taxRatePercent ?? null,
          isTaxExempt: data.isTaxExempt ?? null,
          moadianItemId: data.moadianItemId || null,
          imageKey: data.imageKey || null,
          minStockQty: data.minStockQty ?? null,
          note: data.note || null,
          shelfLifeDays: data.shelfLifeDays ?? null,
          tracingMode: data.tracingMode ?? 'NONE',
          unitId: data.unitId ?? null,
          secondaryUnitId: data.secondaryUnitId ?? null,
          secondaryUnitFactor: data.secondaryUnitFactor ?? null,
          ...(effectiveBarcodes.length > 0
            ? { barcodes: { create: effectiveBarcodes.map((barcode) => ({ organizationId, barcode })) } }
            : {}),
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
      // @@unique([organizationId, itemCode])
      if ((error.meta?.target as string[] | undefined)?.includes('itemCode')) {
        return jsonError('کد کالا قبلاً برای این سازمان ثبت شده است', 409)
      }
      return jsonError('یکی از بارکدها تکراری است و قبلاً برای این سازمان ثبت شده است', 409)
    }
    throw error
  }
}
