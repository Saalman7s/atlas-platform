// ذخیرهٔ خودکار سبدِ در جریان — بیمهٔ قطعی برق (۱۴۰۵/۰۶/۱۲، به درخواست سعید).
//
// مسئله: سر صندوق برق می‌رود یا تب اشتباهی رفرش می‌شود و سبدِ نیمه‌کاره — گاهی ۳۰ قلم
// اسکن‌شده — کامل از بین می‌رود. صفحهٔ فروش هر دقیقه سبد جاری را به این مسیر می‌فرستد و
// اپراتور بعد از برگشت برق، همان را از فهرست فاکتورها «ادامه» می‌دهد.
//
// ⚠️ شمارهٔ فاکتور مصرف نمی‌شود. شمارهٔ این ردیف‌ها `AUTO-<tabId>` است، و تولیدکنندهٔ
// شماره در `app/api/invoices/route.ts` فقط روی `number ~ '^[0-9]+$'` بیشینه می‌گیرد —
// پس این ردیف‌ها برای شمارش نامرئی‌اند و ترتیب شماره‌ها سوراخ نمی‌شود.
//
// ⚠️ هر تب یک ردیف دارد و همان ردیف به‌روزرسانی می‌شود، نه یک ردیف تازه در هر دقیقه —
// وگرنه فهرست فاکتورها در یک ساعت پر از صدها پیش‌نویس می‌شد. کلید یکتا
// `@@unique([organizationId, number])` همین را تضمین می‌کند.
//
// این‌جا عمداً هیچ‌کدام از عوارض جانبی فروش انجام نمی‌شود: نه حرکت انبار، نه مصرف سقف
// شرکت پشتیبان، نه باز کردن شیفت. فقط یک عکس از سبد است.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { computeCategoryDiscount } from '@/lib/pricing/compute-sponsor-split'
import { resolveEffectiveDiscount } from '@/lib/pricing/resolve-effective-discount'
import { resolveInvoiceItemCost } from '@/lib/pricing/resolve-invoice-item-cost'
import { getOrgCampaigns } from '@/lib/pricing/active-campaigns.server'
import { linkBeneficiaryWithoutConsuming } from '@/lib/sponsor/apply-split'
import { invoiceItemInputSchema } from '../validation'

/** شمارهٔ ردیفِ ذخیرهٔ خودکار — عمداً غیرعددی تا در تولید شمارهٔ فاکتور دیده نشود */
const autosaveNumber = (tabId: string) => `AUTO-${tabId}`

const autosaveSchema = z.object({
  // شناسهٔ تب مرورگر؛ در sessionStorage می‌ماند پس رفرش همان تب همان ردیف را ادامه می‌دهد
  tabId: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, 'شناسهٔ تب نامعتبر است'),
  discount: z.number().int().min(0).optional(),
  exhibitionId: z.string().trim().nullable().optional(),
  sponsorCompanyId: z.string().trim().nullable().optional(),
  nationalId: z.string().trim().nullable().optional(),
  customerName: z.string().trim().nullable().optional(),
  customerPhone: z.string().trim().nullable().optional(),
  items: z.array(invoiceItemInputSchema).min(1, 'حداقل یک قلم لازم است'),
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

  const parsed = autosaveSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const productIds = Array.from(new Set(data.items.map((i) => i.productId)))
  const [products, campaigns] = await Promise.all([
    db.product.findMany({
      where: { id: { in: productIds }, organizationId },
      include: { category: { select: { discountPercent: true } } },
    }),
    getOrgCampaigns(organizationId),
  ])
  const productMap = new Map(products.map((p) => [p.id, p]))
  if (productIds.some((id) => !productMap.has(id))) {
    return jsonError('یک یا چند محصول یافت نشد یا متعلق به این سازمان نیست', 404)
  }
  const now = new Date()

  // همان اسنپ‌شاتی که مسیر اصلی ثبت فاکتور می‌سازد — قیمت و نام از Product، نه از کلاینت
  // (همان اولویت کمپین > تخفیف محصول > تخفیف دسته — resolve-effective-discount.ts)
  const items = data.items.map((item) => {
    const product = productMap.get(item.productId)!
    const unitPrice = product.price ?? 0
    const lineTotal = unitPrice * item.qty
    const discount = resolveEffectiveDiscount({
      productPrice: product.price,
      productDiscountPercent: product.discountPercent,
      categoryId: product.categoryId,
      categoryDiscountPercent: product.category.discountPercent,
      campaigns,
      now,
    })
    return {
      productId: product.id,
      productName: product.name,
      barcodeScanned: item.barcodeScanned || null,
      unitPrice,
      qty: item.qty,
      lineTotal,
      discountAmount: computeCategoryDiscount(lineTotal, discount.effectivePercent),
      discountLabel: discount.label,
      supplierId: product.supplierId,
      // کارت ۱۸ فاز ۱۷: همان تابع مسیر اصلی — کالای فقط‌تولیدی هم اینجا بهای صفر نگیرد
      purchaseUnitCost: resolveInvoiceItemCost(product),
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const categoryDiscountTotal = items.reduce((sum, item) => sum + item.discountAmount, 0)
  // تخفیف دستی فقط برای مدیر — همان قید مسیر اصلی، چون این ردیف بعداً «ادامه» داده می‌شود
  const isManager = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
  const discount = isManager ? Math.min(data.discount ?? 0, subtotal) : 0
  const total = subtotal - discount

  const number = autosaveNumber(data.tabId)
  const shared = {
    status: 'DRAFT' as const,
    exhibitionId: data.exhibitionId || null,
    customerName: data.customerName || null,
    customerPhone: data.customerPhone || null,
    subtotal,
    discount,
    total,
    // سهم شرکت پشتیبان عمداً محاسبه نمی‌شود: مصرف سقف فقط با فاکتور CONFIRMED معنی دارد
    // (بند ب-۳) و این ردیف هر دقیقه بازنویسی می‌شود. عدد واقعی موقع ثبت نهایی حساب می‌شود.
    sponsorAmount: 0,
    customerAmount: total - categoryDiscountTotal,
    discountAmount: categoryDiscountTotal,
    eligibleAmount: 0,
  }

  const invoice = await db.$transaction(async (tx) => {
    // کد ملی و شرکت پشتیبان هم ذخیره می‌شوند (از راه beneficiaryId، چون Invoice ستون
    // nationalId ندارد) تا بازیابیِ بعد از قطعی برق همهٔ فیلدها را برگرداند، نه فقط اقلام.
    // سقف مصرف نمی‌شود.
    const beneficiaryId =
      data.exhibitionId && data.sponsorCompanyId && data.nationalId
        ? await linkBeneficiaryWithoutConsuming(tx, {
            organizationId,
            exhibitionId: data.exhibitionId,
            sponsorCompanyId: data.sponsorCompanyId,
            nationalId: data.nationalId,
          })
        : null

    const existing = await tx.invoice.findFirst({
      where: { organizationId, number },
      select: { id: true, status: true },
    })

    // ⚠️ اگر ردیف قبلی دیگر DRAFT نیست یعنی اپراتور همان را نهایی کرده — دست نمی‌زنیم و
    // با یک شمارهٔ تازه شروع نمی‌کنیم؛ کلاینت بعد از ثبت، ردیف را پاک می‌کند.
    if (existing && existing.status !== 'DRAFT') return null

    if (existing) {
      // اقلام کامل جایگزین می‌شوند — سبد ممکن است قلمی کم کرده باشد
      await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } })
      return tx.invoice.update({
        where: { id: existing.id },
        data: { ...shared, beneficiaryId, items: { create: items } },
        include: { items: true },
      })
    }

    return tx.invoice.create({
      data: {
        organizationId,
        number,
        createdById: user.id,
        ...shared,
        beneficiaryId,
        items: { create: items },
      },
      include: { items: true },
    })
  })

  if (!invoice) return jsonError('این پیش‌نویس قبلاً نهایی شده است', 409)

  return NextResponse.json({ success: true, data: invoice })
}

/** پاک کردن ردیفِ ذخیرهٔ خودکارِ یک تب — بعد از ثبت واقعی فاکتور صدا زده می‌شود */
export async function DELETE(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const tabId = req.nextUrl.searchParams.get('tabId')
  if (!tabId) return jsonError('شناسهٔ تب الزامی است', 422)

  // فقط ردیف DRAFTِ خودِ ذخیرهٔ خودکار — یک فاکتور واقعی هرگز از این مسیر حذف نمی‌شود
  await db.invoice.deleteMany({
    where: { organizationId, number: autosaveNumber(tabId), status: 'DRAFT' },
  })

  return NextResponse.json({ success: true, data: null })
}
