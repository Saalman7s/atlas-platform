// اعمال یک ImportBatch در یک تراکنش — پیش‌نمایش اجباری بود (بند ب-۳)، این مسیر همان
// «کاربر تأیید می‌کند» → «اعمال در یک تراکنش» است. تطبیق دوباره و تازه محاسبه می‌شود
// (نه تکیه بر نتیجهٔ زمان پیش‌نمایش) چون ممکن است بین پیش‌نمایش و تأیید چیزی در دیتابیس
// عوض شده باشد (مثلاً import دیگری هم‌زمان همان کالا را ساخته).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateSkuBatch } from '@/lib/generate-sku'
import { matchProduct } from '@/lib/import/match-product'
import { computeSellPrice } from '@/lib/pricing/compute-sell-price'
import { resolvePricingForCategory } from '@/lib/pricing/resolve-pricing.server'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { computeRepresentativeUnitCost } from '@/lib/inventory/unpack-cost'
import { jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'
import type { ImportBatchItem } from '@prisma/bazaar-client'
import type { Tx } from '@/lib/db'

/**
 * فاز ۱۰ بند ۴ (تصمیم سعید: مدل «الف» — یک کالا، دو واحد، همیشه یک قیمت): وقتی واحد
 * ردیف فاکتور «بسته» است و packQty از نام استخراج شده، موجودی همیشه بر حسب تکی نگه
 * داشته می‌شود — مقدار واقعی ورودی qty×packQty عدد است، نه qty بسته. قیمت خرید هم
 * به‌ازای هر تکی ذخیره می‌شود (رند‌شده — جمع دقیق در lib/inventory/unpack-cost تست شده،
 * ولی Product.purchasePrice مثل همیشهٔ این پروژه فقط «آخرین قیمت» تک‌مقداری است).
 */
// کارت ۰۱c — `ImportBatchItem.unitPrice` در تایپ خام Prisma هنوز `Decimal` است؛ مرز
// خواندن db.ts آن را به `number` تبدیل می‌کند، پس item واقعی (از db.importBatch.findUnique)
// همین الان number می‌دهد.
function resolvePurchaseUnits(
  item: Pick<ImportBatchItem, 'qty' | 'unit' | 'packQty'> & { unitPrice: number },
): { qty: number; unitCost: number } {
  if (item.unit === 'بسته' && item.packQty && item.packQty > 1) {
    return { qty: item.qty * item.packQty, unitCost: computeRepresentativeUnitCost(item.unitPrice, item.packQty) }
  }
  return { qty: item.qty, unitCost: item.unitPrice }
}

/**
 * کد فروشنده «باید» در بستر فروشنده یکتا باشد (پیوست ۱-۱)، ولی داده‌های واقعی فاکتور
 * گاهی این فرض را نقض می‌کنند (مثلاً یک کد عمومی/جای‌گذار برای چند کالای متفاوت).
 * برای این‌که چنین ردیفی کل تراکنش import را با P2002 نشکند، پیش از create چک می‌کنیم؛
 * اگر کد از قبل (در همین تراکنش یا قبلاً) به محصول دیگری وصل بود، سکوت می‌کنیم —
 * آن ردیف فقط از تطبیق با کد محروم می‌ماند، تطبیق بعدی‌اش با نام انجام می‌شود.
 */
async function linkSupplierCodeIfFree(
  tx: Tx,
  organizationId: string,
  supplierId: string,
  code: string,
  productId: string,
) {
  const existing = await tx.productSupplierCode.findUnique({
    where: { organizationId_supplierId_code: { organizationId, supplierId, code } },
  })
  if (!existing) {
    await tx.productSupplierCode.create({ data: { organizationId, supplierId, productId, code } })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // قیمت فروش پیش‌نمایش‌شده، هرچه کاربر در پیش‌نمایش اصلاح کرده — کلید، شناسهٔ ImportBatchItem
  // (بند الف-۲ فاز ۳): هرچه کاربر تصحیح کند باید همان ذخیره شود، نه بازمحاسبهٔ فرمول
  const priceOverrides: Record<string, number> = {}
  try {
    const body = (await req.json()) as { prices?: Record<string, number> } | null
    if (body?.prices && typeof body.prices === 'object') {
      for (const [itemId, value] of Object.entries(body.prices)) {
        if (Number.isFinite(value) && value > 0) priceOverrides[itemId] = Math.round(value)
      }
    }
  } catch {
    // بدنه اختیاری است — درخواست بدون override هم معتبر است (پیش‌نمایش قدیمی/تست)
  }

  const { id } = await params
  const batch = await db.importBatch.findFirst({
    where: { id, organizationId },
    include: { items: { orderBy: { rowIndex: 'asc' } } },
  })
  if (!batch) return jsonError('دستهٔ ورودی یافت نشد', 404)

  // idempotency: اگر قبلاً تأیید شده، دوباره اعمال نکن
  if (batch.status !== 'PENDING') {
    return jsonError('این دستهٔ ورودی قبلاً تأیید یا لغو شده است', 409)
  }

  const applicableItems = batch.items.filter((item) => item.status !== 'PROBLEM')

  // فاز ۱۷ بخش ج: قاعدهٔ قیمت دیگر ثابت در کد نیست — از سازمان با override دستهٔ همین
  // بچ خوانده می‌شود. عمداً **بیرون** از $transaction: فقط خواندنِ تنظیمات است و
  // نگه‌داشتن تراکنش برای دو کوئری بی‌ربط، قفل‌ها را بی‌دلیل طولانی می‌کند.
  const pricingSettings = await resolvePricingForCategory(organizationId, batch.categoryId)

  try {
    const updated = await db.$transaction(async (tx) => {
      // مرحلهٔ ۱ — فقط تطبیق (بدون هیچ نوشتنی)، به‌ترتیب rowIndex.
      // اگر دو ردیف در همین بچ nameNormalized یکسانی داشتند (فاکتور همان کالا را دوبار
      // با کد فروشندهٔ متفاوت آورده)، فقط اولی «جدید» حساب می‌شود؛ بقیه به همان
      // nameNormalized ارجاع می‌گیرند تا در مرحلهٔ ۳ روی همان محصولِ تازه‌ساخته اعمال شوند —
      // وگرنه tx.product.create دوبار با nameNormalized یکسان صدا می‌خورد و P2002 می‌گیریم.
      type Resolution =
        | { kind: 'existing'; productId: string; needsSupplierCodeLink: boolean }
        | { kind: 'newFirst' }
        | { kind: 'newDuplicateOf'; nameNormalized: string }

      const resolutions = new Map<string, Resolution>()
      const firstNewNameSeen = new Set<string>()
      let newCount = 0

      for (const item of applicableItems) {
        const match = await matchProduct(tx, organizationId, batch.supplierId, item.supplierCode, item.nameNormalized)
        if (!match.isNew) {
          resolutions.set(item.id, {
            kind: 'existing',
            productId: match.productId!,
            needsSupplierCodeLink: match.needsSupplierCodeLink,
          })
        } else if (firstNewNameSeen.has(item.nameNormalized)) {
          resolutions.set(item.id, { kind: 'newDuplicateOf', nameNormalized: item.nameNormalized })
        } else {
          firstNewNameSeen.add(item.nameNormalized)
          resolutions.set(item.id, { kind: 'newFirst' })
          newCount += 1
        }
      }

      // مرحلهٔ ۲ — SKU لازم برای همهٔ کالاهای واقعاً جدید را یک‌جا و با یک قفل تولید کن
      // (پیوست ۱-۳: تلهٔ هم‌زمانی شماره‌گذاری — یکی‌یکی داخل حلقه نه). SKU حالا per-دسته است
      // و همهٔ ردیف‌های یک batch به همان یک دسته (batch.categoryId) تعلق دارند.
      const newSkus = await generateSkuBatch(tx, organizationId, batch.categoryId, newCount)

      // مرحلهٔ ۳ — اعمال، به همان ترتیب rowIndex. چون «newFirst» همیشه پیش از
      // «newDuplicateOf» متناظرش در این ترتیب می‌آید، وقتی به یک duplicate می‌رسیم
      // productId واقعی‌اش از قبل در createdProductIdByName موجود است.
      const createdProductIdByName = new Map<string, string>()
      let duplicateCount = 0

      for (const item of applicableItems) {
        const resolution = resolutions.get(item.id)!
        let productId: string

        const { qty: purchaseUnits, unitCost: purchaseUnitCost } = resolvePurchaseUnits(item)

        if (resolution.kind === 'newFirst') {
          const { sku, skuSeq } = newSkus.shift()!
          const sellPrice =
            priceOverrides[item.id] ??
            computeSellPrice(purchaseUnitCost, null, pricingSettings).sellPrice
          // فاز ۱۰: stockQty با ۰ ساخته می‌شود و بلافاصله با applyStockMove اتمیک بالا می‌رود
          // تا از همان لحظهٔ تولد کالا، کش با کاردکس هم‌خوان باشد (نه یک مقدار اولیهٔ بی‌سند).
          const created = await tx.product.create({
            data: {
              organizationId,
              name: item.rawName,
              nameNormalized: item.nameNormalized,
              sku,
              skuSeq,
              categoryId: batch.categoryId,
              supplierId: batch.supplierId,
              unit: item.unit,
              purchasePrice: purchaseUnitCost,
              // فاز ۱۷: «آخرین بهای تمام‌شدهٔ شناخته‌شده». در این مسیر برابر خودِ قیمت
              // خرید است چون import PDF سند هزینه و سرشکن ندارد — مسیر فاکتور خرید
              // بعداً با landedUnitCost (شامل حمل و بسته‌بندی) بازنویسی‌اش می‌کند.
              currentUnitCost: purchaseUnitCost,
              price: sellPrice,
              stockQty: 0,
              noBarcode: false,
            },
          })
          productId = created.id
          createdProductIdByName.set(item.nameNormalized, productId)
          await applyStockMove(tx, {
            organizationId,
            productId,
            type: 'PURCHASE',
            qty: purchaseUnits,
            unitCost: purchaseUnitCost,
            importBatchId: batch.id,
            createdById: user.id,
          })
          if (item.supplierCode) {
            await linkSupplierCodeIfFree(tx, organizationId, batch.supplierId, item.supplierCode, productId)
          }
        } else if (resolution.kind === 'newDuplicateOf') {
          // همان محصولی که چند سطر بالاتر در همین بچ ساخته شد — فقط موجودی جمع می‌شود
          productId = createdProductIdByName.get(resolution.nameNormalized)!
          await applyStockMove(tx, {
            organizationId,
            productId,
            type: 'PURCHASE',
            qty: purchaseUnits,
            unitCost: purchaseUnitCost,
            importBatchId: batch.id,
            createdById: user.id,
          })
          if (item.supplierCode) {
            await linkSupplierCodeIfFree(tx, organizationId, batch.supplierId, item.supplierCode, productId)
          }
        } else {
          duplicateCount += 1
          productId = resolution.productId
          const existing = await tx.product.findUniqueOrThrow({ where: { id: productId } })
          const sellPrice =
            priceOverrides[item.id] ??
            computeSellPrice(purchaseUnitCost, existing, pricingSettings).sellPrice
          await tx.product.update({
            where: { id: existing.id },
            data: {
              purchasePrice: purchaseUnitCost,
              // ⚠️ همراه purchasePrice به‌روز می‌شود، وگرنه کالایی که قبلاً از فاکتور
              // خرید بهای تمام‌شده گرفته و حالا دوباره import شده، یک عدد کهنه را به
              // قیمت‌گذاری می‌داد.
              currentUnitCost: purchaseUnitCost,
              unit: existing.unit ?? item.unit,
              ...(sellPrice !== null ? { price: sellPrice } : {}),
            },
          })
          await applyStockMove(tx, {
            organizationId,
            productId,
            type: 'PURCHASE',
            qty: purchaseUnits,
            unitCost: purchaseUnitCost,
            importBatchId: batch.id,
            createdById: user.id,
          })
          if (resolution.needsSupplierCodeLink && item.supplierCode) {
            await linkSupplierCodeIfFree(tx, organizationId, batch.supplierId, item.supplierCode, productId)
          }
        }

        await tx.importBatchItem.update({
          where: { id: item.id },
          data: { productId, status: resolution.kind === 'existing' ? 'DUPLICATE' : 'NEW' },
        })
      }

      return tx.importBatch.update({
        where: { id: batch.id },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date(),
          newCount,
          duplicateCount,
        },
        include: { items: { orderBy: { rowIndex: 'asc' } }, supplier: true, category: true },
      })
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('برخورد هم‌زمانی هنگام اعمال import — دوباره تلاش کنید', 409)
    }
    throw error
  }
}
