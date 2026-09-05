// Source: apps/payroll/app/api/payroll-import/route.ts (الگوی «ذخیرهٔ خام + پیش‌نمایش pending
// قبل از هر اعتبارسنجی ردیفی» — همان شکل «آپلود → پیش‌نمایش → تأیید» که ب-۳ در PHASE2.md می‌خواهد)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizePersianText } from '@atlas/persian-text'
import { parseInvoicePdf } from '@/lib/pdf-invoice/parse-invoice'
import { computeSellPrice } from '@/lib/pricing/compute-sell-price'
import { resolvePricingForCategory } from '@/lib/pricing/resolve-pricing.server'
import { matchProduct } from '@/lib/import/match-product'
import { jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'

const MAX_FILE_SIZE = 20 * 1024 * 1024

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const file = form.get('file')
  if (!(file instanceof File)) return jsonError('فایل PDF الزامی است', 400)
  if (file.size === 0) return jsonError('فایل خالی است', 400)
  if (file.size > MAX_FILE_SIZE) return jsonError('حجم فایل بیش از حد مجاز است (حداکثر ۲۰ مگابایت)', 400)

  const currencyRaw = form.get('currency')
  const currency = currencyRaw === 'TOMAN' ? 'TOMAN' : 'RIAL' // پیش‌فرض ریال — بیشتر فاکتورها همین‌اند (فاز ۳ الف-۱)

  const supplierId = form.get('supplierId')
  const supplierName = form.get('supplierName')

  let supplier: { id: string } | null = null
  if (typeof supplierId === 'string' && supplierId) {
    supplier = await db.supplier.findFirst({ where: { id: supplierId, organizationId }, select: { id: true } })
    if (!supplier) return jsonError('فروشنده یافت نشد', 404)
  } else if (typeof supplierName === 'string' && supplierName.trim()) {
    const name = supplierName.trim()
    supplier =
      (await db.supplier.findFirst({ where: { organizationId, name }, select: { id: true } })) ??
      (await db.supplier.create({ data: { organizationId, name }, select: { id: true } }))
  } else {
    return jsonError('فروشنده الزامی است — یکی را انتخاب کنید یا نام فروشندهٔ جدید را بنویسید', 400)
  }

  // فاز ۴ بند ۲: دسته‌بندی هم مثل تأمین‌کننده پیش از پردازش انتخاب می‌شود — روی همهٔ
  // ردیف‌های این فایل اعمال می‌شود (Product.categoryId اجباری است)
  const categoryIdRaw = form.get('categoryId')
  if (typeof categoryIdRaw !== 'string' || !categoryIdRaw) {
    return jsonError('دسته‌بندی الزامی است', 400)
  }
  const category = await db.category.findFirst({ where: { id: categoryIdRaw, organizationId }, select: { id: true } })
  if (!category) return jsonError('دسته‌بندی یافت نشد', 404)

  const buffer = Buffer.from(await file.arrayBuffer())
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    return jsonError('فایل PDF معتبر نیست', 400)
  }

  let parsed: Awaited<ReturnType<typeof parseInvoicePdf>>
  try {
    parsed = await parseInvoicePdf(buffer, currency)
  } catch (err) {
    console.error('[import/pdf/parse] خطا در رمزگشایی PDF', err)
    return jsonError('رمزگشایی فایل PDF ناموفق بود', 422)
  }

  if (parsed.rows.length === 0) {
    return jsonError('هیچ ردیف کالایی در این فاکتور پیدا نشد', 422)
  }

  // پیش‌نمایش: وضعیت هر ردیف را با همان ترتیب تطبیقِ پیوست ۱-۲ می‌سنجیم، بدون نوشتن در دیتابیس
  // (به‌جز خودِ رکورد ImportBatch — که فقط تاریخچه است، محصولی نمی‌سازد یا به‌روز نمی‌کند)
  let newCount = 0
  let duplicateCount = 0
  let problemCount = 0
  // اگر دو ردیف در همین فاکتور nameNormalized یکسانی داشتند (کالای یکسان با کد فروشندهٔ
  // متفاوت)، فقط اولی «جدید» نشان داده شود — تأیید هم دقیقاً همین قاعده را دارد
  // (mergeهای درون‌بچ در confirm/route.ts)، پیش‌نمایش باید با آن یکی باشد
  const seenNewNamesInFile = new Set<string>()

  const itemsData = []
  for (const row of parsed.rows) {
    if (row.problem) {
      problemCount += 1
      itemsData.push({
        rowIndex: row.rowIndex,
        supplierCode: row.supplierCode,
        rawName: row.rawName,
        nameNormalized: row.nameNormalized,
        unit: row.unit,
        qty: row.qty,
        unitPrice: row.unitPrice,
        amount: row.amount,
        discountAmount: row.discountAmount,
        netAmount: row.netAmount,
        packQty: row.packQty,
        status: 'PROBLEM' as const,
        problemReason: row.problem,
        productId: null,
      })
      continue
    }

    const match = await matchProduct(db, organizationId, supplier.id, row.supplierCode, row.nameNormalized)
    const isIntraFileDuplicate = match.isNew && seenNewNamesInFile.has(row.nameNormalized)
    if (match.isNew) {
      if (!isIntraFileDuplicate) {
        newCount += 1
        seenNewNamesInFile.add(row.nameNormalized)
      } else {
        duplicateCount += 1
      }
    } else {
      duplicateCount += 1
    }

    itemsData.push({
      rowIndex: row.rowIndex,
      supplierCode: row.supplierCode,
      rawName: row.rawName,
      nameNormalized: row.nameNormalized,
      unit: row.unit,
      qty: row.qty,
      unitPrice: row.unitPrice,
      amount: row.amount,
      discountAmount: row.discountAmount,
      netAmount: row.netAmount,
      packQty: row.packQty,
      status: match.isNew && !isIntraFileDuplicate ? ('NEW' as const) : ('DUPLICATE' as const),
      problemReason: null,
      productId: match.productId,
    })
  }

  // قبل از ثبت batch جدید، هر ایمپورت نیمه‌کارهٔ همین فروشنده را لغو می‌کنیم تا
  // در فهرست «در انتظار» جمع نشوند و مانع پردازش‌های بعدی نشوند. هر دو عملیات
  // در یک تراکنش انجام می‌شوند تا در صورت خطا هیچ‌کدام نیمه‌کاره باقی نماند.
  const [, batch] = await db.$transaction([
    db.importBatch.updateMany({
      where: {
        organizationId,
        supplierId: supplier.id,
        status: 'PENDING',
      },
      data: { status: 'CANCELLED' },
    }),
    db.importBatch.create({
      data: {
        organizationId,
        supplierId: supplier.id,
        categoryId: category.id,
        fileName: file.name,
        fileSize: file.size,
        currency,
        invoiceDate: parsed.invoiceDate,
        uploadedById: user.id,
        totalRows: itemsData.length,
        newCount,
        duplicateCount,
        problemCount,
        items: { create: itemsData },
      },
      include: { items: { orderBy: { rowIndex: 'asc' } }, supplier: true, category: true },
    }),
  ])

  // پیش‌نمایش قیمت فروش پیشنهادی (بند ب-۵): برای ردیف‌های تکراری، قیمت فعلی همان محصول
  // پایه است؛ برای ردیف‌های جدید فرمول از صفر حساب می‌شود. هیچ‌چیز اینجا ذخیره نمی‌شود —
  // فقط برای پیش‌نمایش محاسبه و به پاسخ اضافه می‌شود، محاسبهٔ قطعی در confirm انجام می‌شود.
  // فاز ۱۷ بخش ج: قاعدهٔ قیمت دیگر ثابت در کد نیست — از سازمان با override دستهٔ همین
  // بچ خوانده می‌شود. سازمانی که چیزی تنظیم نکرده دقیقاً همان عدد دیروز را می‌گیرد.
  const pricingSettings = await resolvePricingForCategory(organizationId, batch.categoryId)

  const productIds = batch.items.map((item) => item.productId).filter((id): id is string => !!id)
  const existingProducts =
    productIds.length > 0
      ? await db.product.findMany({ where: { id: { in: productIds } }, select: { id: true, price: true } })
      : []
  const priceById = new Map(existingProducts.map((p) => [p.id, p.price]))

  const itemsWithPricePreview = batch.items.map((item) => {
    const existingPrice = item.productId ? (priceById.get(item.productId) ?? null) : null
    const sellPrice = computeSellPrice(
      item.unitPrice,
      existingPrice !== null ? { id: item.productId!, price: existingPrice } : null,
      pricingSettings,
    )
    return { ...item, sellPricePreview: sellPrice.sellPrice, priceNeedsReview: sellPrice.needsReview }
  })

  return NextResponse.json(
    { success: true, data: { batch: { ...batch, items: itemsWithPricePreview } } },
    { status: 201 },
  )
}
