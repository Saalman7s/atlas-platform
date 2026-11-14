// فاز ۱۴ (docs/bazaar/features/hypermarket-kalapix-lookup.md): ثبت سریع کالای هایپرمارکت.
// دسته‌بندی همیشه «هایپرمارکت» است (بند ۲) — categoryId از بدنهٔ درخواست گرفته نمی‌شود.
//
// کارت ۱۷ فاز ۲۷ (Q18=الف): دسته از Organization.quickAddCategoryId خوانده می‌شود؛
// fallback به slug='hypermarket' فقط وقتی quickAddCategoryId روی null باشد (سه نصب
// موجود پیش از باز شدن صفحهٔ تنظیمات). این fallback عمداً حذف نشده تا نصب‌های موجود
// بدون تغییر کار کنند.
//
// نکتهٔ دسترسی (بند ۵، حل‌شده پیش از این فاز — کامیت 33486dd9): نقش واقعی اپراتور پای صندوق
// نمایشگاه OPERATOR است، نه ADMIN. به همین دلیل این مسیر هم عمداً requireAdmin ندارد — فقط
// requireSession، هم‌ردهٔ /pos و /barcode-assign. تأمین‌کننده با فراخوانی POST /api/suppliers
// از سمت کلاینت findOrCreate می‌شود (آن مسیر هم دیگر requireAdmin ندارد)، نه با پیاده‌سازی
// دوباره‌اش اینجا — همان چیزی که سند می‌گوید: «فقط ازش استفاده کن».
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { normalizeBarcode, normalizePersianText } from '@atlas/persian-text'
import { generateSku } from '@/lib/generate-sku'
import { barcodeFieldSchema } from '../../../(protected)/products/lib/validation'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

const bodySchema = z.object({
  barcode: barcodeFieldSchema,
  name: z.string().trim().min(1, 'نام کالا الزامی است'),
  brandName: z.string().trim().nullable().optional(),
  supplierId: z.string().trim().min(1, 'تأمین‌کننده الزامی است'),
  price: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد'),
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

  const barcode = normalizeBarcode(data.barcode)
  const nameNormalized = normalizePersianText(data.name)

  // کارت ۱۷ / Q18=الف: دسته از تنظیمات سازمان (quickAddCategoryId) — fallback به slug
  // فقط وقتی تنظیم هنوز null است (نصب‌های قبل از باز کردن صفحهٔ تنظیمات).
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { quickAddCategoryId: true },
  })
  let category = null
  if (org?.quickAddCategoryId) {
    category = await db.category.findFirst({
      where: { id: org.quickAddCategoryId, organizationId },
    })
  }
  if (!category) {
    // fallback: slug='hypermarket' — سازگاری با سه نصب موجود
    category = await db.category.findFirst({ where: { organizationId, slug: 'hypermarket' } })
  }
  if (!category) {
    return jsonError('دستهٔ افزودن سریع برای این سازمان تعریف نشده است', 500)
  }

  const supplier = await db.supplier.findFirst({ where: { id: data.supplierId, organizationId } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)

  // پیش‌بررسی — پیام دقیق‌تر از P2002 خام (معیار پذیرش بند ۶: «پیام روشن با نام محصول»)
  const existingBarcode = await db.productBarcode.findFirst({
    where: { organizationId, barcode },
    include: { product: { select: { name: true } } },
  })
  if (existingBarcode) {
    return jsonError(`این بارکد قبلاً برای «${existingBarcode.product.name}» ثبت شده است`, 409)
  }

  const duplicateName = await db.product.findFirst({
    where: { organizationId, nameNormalized, isActive: true },
    select: { name: true },
  })
  if (duplicateName) {
    return jsonError(`کالایی با نام «${duplicateName.name}» قبلاً ثبت شده است`, 409)
  }

  try {
    const product = await db.$transaction(async (tx) => {
      const { sku, skuSeq } = await generateSku(tx, organizationId, category.id)

      return tx.product.create({
        data: {
          organizationId,
          name: data.name,
          nameNormalized,
          sku,
          skuSeq,
          price: data.price,
          categoryId: category.id,
          supplierId: supplier.id,
          brandName: data.brandName || null,
          barcodes: { create: [{ organizationId, barcode }] },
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
      return jsonError('این بارکد یا نام همین الان توسط کالای دیگری ثبت شد', 409)
    }
    throw error
  }
}
