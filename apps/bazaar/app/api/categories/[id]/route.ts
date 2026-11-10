// Source: apps/bazaar/app/api/products/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
// فاز ۲۷ کارت ۱۰ — API گروه کالا: PATCH (rename/isActive) + DELETE با گارد تاریخچه.
// Q17-ج: PATCH { isActive } بدون cascade؛ Q40=ج: DELETE ممنوع اگر سابقهٔ فروش/خرید.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'
// ─── طرح اعتبارسنجی PATCH (همهٔ فیلدها اختیاری — partial update) ─────────────
const patchApiSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته‌بندی الزامی است').optional(),
  // Q17-ج: تغییر وضعیت فعال/غیرفعال — cascade نمی‌شود (کارت ۱۱ فیلتر را مدیریت می‌کند)
  isActive: z.boolean().optional(),
  // Q6=الف+ب: nullable
  skuPrefix: z.string().trim().min(1, 'پیشوند SKU نمی‌تواند خالی باشد').max(20, 'پیشوند SKU خیلی طولانی است').nullable().optional(),
  numericCode: z.number().int('کد عددی باید عدد صحیح باشد').min(0).max(99).nullable().optional(),
  discountPercent: z.number().int('درصد تخفیف باید عدد صحیح باشد').min(0).max(100).nullable().optional(),
  taxRatePercent: z.number().int('نرخ مالیات باید عدد صحیح باشد').min(0).max(100).nullable().optional(),
  isTaxExempt: z.boolean().nullable().optional(),
  minStockQty: z.number().int('حداقل موجودی باید عدد صحیح باشد').min(0).nullable().optional(),
  salesAccountId: z.string().trim().min(1).nullable().optional(),
  cogsAccountId: z.string().trim().min(1).nullable().optional(),
  inventoryAccountId: z.string().trim().min(1).nullable().optional(),
  vatAccountId: z.string().trim().min(1).nullable().optional(),
  pricingMarkupPercent: z.number().int().min(0).max(1000).nullable().optional(),
  pricingThreshold: z.number().int().min(0).nullable().optional(),
  pricingStepBelow: z.number().int().min(0).nullable().optional(),
  pricingStepAtOrAbove: z.number().int().min(0).nullable().optional(),
  // جابه‌جایی والد از طریق PATCH ممنوع — از /api/categories/[id]/move استفاده کنید (کارت ۱۰).
  // parentId از این‌جا حذف شد تا path دست‌نخورده بماند (PACK.md §۲).
})

// ─── توابع خالص صادرشده (بدون کوئری) ─────────────────────────────────────────
// از بدنهٔ handler جدا تا بدون NextRequest/session واقعی تست‌پذیر باشند.

export interface CategoryDecision {
  ok: true
}

export interface CategoryRefusal {
  ok: false
  message: string
  status: number
}

export type CategoryResult = CategoryDecision | CategoryRefusal

/**
 * آیا یک گروه قابل حذف است؟ همهٔ سه گارد:
 * - زیرگروه دارد → ۴۰۹
 * - کالای مستقیم دارد → ۴۰۹
 * - سابقهٔ فروش/خرید دارد (Q40=ج) → ۴۰۹ (فقط isActive=false مجاز است)
 * historyCount مجموع ردیف‌های InvoiceItem.categoryIdAtSale + PurchaseInvoiceItem.categoryIdAtPurchase
 * است — صدازننده کوئری را می‌زند، این تابع فقط تصمیم می‌گیرد (تست‌پذیری).
 */
export function canDeleteCategory(childCount: number, productCount: number, historyCount: number): CategoryResult {
  if (childCount > 0) {
    return {
      ok: false,
      message: `این دسته‌بندی دارای ${childCount} زیردسته است و قابل حذف نیست. ابتدا زیردسته‌ها را حذف یا منتقل کنید.`,
      status: 409,
    }
  }
  if (productCount > 0) {
    return {
      ok: false,
      message: `این دسته‌بندی به ${productCount} کالا متصل است و قابل حذف نیست. ابتدا کالاها را به دستهٔ دیگری منتقل کنید.`,
      status: 409,
    }
  }
  if (historyCount > 0) {
    return {
      ok: false,
      message: `این دسته‌بندی در ${historyCount} قلم فروش یا خرید ثبت شده است و به‌خاطر حفظ تاریخچه قابل حذف فیزیکی نیست. برای خروج از دسترس، آن را غیرفعال کنید.`,
      status: 409,
    }
  }
  return { ok: true }
}

/**
 * نگاشت خطاهای پرتاب‌شده از تراکنش‌های دسته‌بندی به (پیام، کد HTTP).
 * null یعنی خطا شناخته‌نشده — صدازننده باید دوباره throw کند (۵۰۰).
 *
 * P2003 / FK violation: وقتی InvoiceItem یا PurchaseInvoiceItem با onDelete: Restrict
 * اجازهٔ حذف نمی‌دهند — همان پیام گارد تاریخچهٔ canDeleteCategory، چون این کد
 * race condition نادر را پوشش می‌دهد (شمارش پیش از تراکنش vs. اجرای واقعی).
 */
export function mapCategoryError(err: unknown): { message: string; status: number } | null {
  if (typeof err === 'object' && err !== null) {
    const e = err as { code?: string; message?: string }
    // P2003: Foreign key constraint failed — RESTRICT-blocked delete (Q40=ج safeguard)
    if (e.code === 'P2003') {
      return {
        message: 'این دسته‌بندی در سوابق فروش یا خرید ثبت شده است و به‌خاطر حفظ تاریخچه قابل حذف فیزیکی نیست. برای خروج از دسترس، آن را غیرفعال کنید.',
        status: 409,
      }
    }
    if (e.code === 'P2002') {
      return { message: 'مقدار تکراری است', status: 409 }
    }
  }
  return null
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.category.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دسته‌بندی یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = patchApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // ─── یکتایی نام (فقط اگر name در PATCH آمده) ─────────────────────────────
  if (data.name !== undefined) {
    const conflicting = await db.category.findFirst({
      where: { organizationId, name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
    })
    if (conflicting) return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
  }

  // ─── یکتایی skuPrefix/numericCode (فقط اگر مقدار تغییر می‌کند) ─────────────
  if (data.skuPrefix !== undefined && data.skuPrefix !== null) {
    const conflictingPrefix = await db.category.findFirst({
      where: { organizationId, skuPrefix: data.skuPrefix, id: { not: id } },
    })
    if (conflictingPrefix) {
      return jsonError(`پیشوند SKU «${data.skuPrefix}» قبلاً برای دستهٔ «${conflictingPrefix.name}» استفاده شده است`, 409)
    }
  }
  if (data.numericCode !== undefined && data.numericCode !== null) {
    const conflictingCode = await db.category.findFirst({
      where: { organizationId, numericCode: data.numericCode, id: { not: id } },
    })
    if (conflictingCode) {
      return jsonError(`کد عددی «${data.numericCode}» قبلاً برای دستهٔ «${conflictingCode.name}» استفاده شده است`, 409)
    }
  }

  // ─── ساخت payload بر اساس فیلدهای موجود در PATCH ─────────────────────────
  // ⚠️ PATCH که فقط نام/isActive را تغییر می‌دهد نباید path را لمس کند
  // (PACK.md §۲: path زنجیرهٔ id است؛ rename هرگز path را بازنویسی نمی‌کند).
  // جابه‌جایی والد فقط از طریق POST /api/categories/[id]/move مجاز است.
  const updateData: Record<string, unknown> = {}

  if (data.name !== undefined) {
    updateData.name = data.name
    updateData.slug = slugify(data.name)
  }

  // Q17-ج: PATCH { isActive } — فقط همین گره؛ فرزندان cascade نمی‌شوند.
  // کارت ۱۱ پیکر را با فیلتر روی زنجیرهٔ نیاکان (path.startsWith) پنهان می‌کند.
  if (data.isActive !== undefined) updateData.isActive = data.isActive

  if (data.skuPrefix !== undefined) updateData.skuPrefix = data.skuPrefix
  if (data.numericCode !== undefined) updateData.numericCode = data.numericCode
  if (data.discountPercent !== undefined) updateData.discountPercent = data.discountPercent
  if (data.taxRatePercent !== undefined) updateData.taxRatePercent = data.taxRatePercent
  if (data.isTaxExempt !== undefined) updateData.isTaxExempt = data.isTaxExempt
  if (data.minStockQty !== undefined) updateData.minStockQty = data.minStockQty
  if (data.salesAccountId !== undefined) updateData.salesAccountId = data.salesAccountId
  if (data.cogsAccountId !== undefined) updateData.cogsAccountId = data.cogsAccountId
  if (data.inventoryAccountId !== undefined) updateData.inventoryAccountId = data.inventoryAccountId
  if (data.vatAccountId !== undefined) updateData.vatAccountId = data.vatAccountId
  if (data.pricingMarkupPercent !== undefined) updateData.pricingMarkupPercent = data.pricingMarkupPercent
  if (data.pricingThreshold !== undefined) updateData.pricingThreshold = data.pricingThreshold
  if (data.pricingStepBelow !== undefined) updateData.pricingStepBelow = data.pricingStepBelow
  if (data.pricingStepAtOrAbove !== undefined) updateData.pricingStepAtOrAbove = data.pricingStepAtOrAbove

  if (Object.keys(updateData).length === 0) {
    return jsonError('هیچ فیلدی برای به‌روزرسانی داده نشده است', 422)
  }

  try {
    const category = await db.category.update({
      where: { id },
      data: updateData,
    })
    return NextResponse.json({ success: true, data: category })
  } catch (error: any) {
    const mapped = mapCategoryError(error)
    if (mapped) return jsonError(mapped.message, mapped.status)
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
  const existing = await db.category.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دسته‌بندی یافت نشد', 404)

  // ─── گاردهای حذف: زیردسته + کالا + تاریخچه (Q40=ج) ─────────────────────────
  // Q40=ج: گروهی که حتی یک قلم فروش/خرید/مرجوعی به آن اشاره می‌کند (categoryIdAtSale /
  // categoryIdAtPurchase — کارت ۲۸) هرگز فیزیکی حذف نمی‌شود — فقط isActive=false.
  // این تضمین می‌کند «فروش به تفکیک گروه» دوره‌های گذشته دست‌نخورده بماند.
  const [productCount, childCount, saleHistoryCount, purchaseHistoryCount] = await Promise.all([
    db.product.count({ where: { organizationId, categoryId: id } }),
    db.category.count({ where: { organizationId, parentId: id } }),
    db.invoiceItem.count({ where: { categoryIdAtSale: id } }),
    db.purchaseInvoiceItem.count({ where: { categoryIdAtPurchase: id } }),
  ])

  const historyCount = saleHistoryCount + purchaseHistoryCount
  const check = canDeleteCategory(childCount, productCount, historyCount)
  if (!check.ok) {
    return jsonError(check.message, check.status)
  }

  try {
    await db.category.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error: any) {
    // P2003: FK RESTRICT — race condition بین شمارش پیش از تراکنش و اجرای حذف
    const mapped = mapCategoryError(error)
    if (mapped) return jsonError(mapped.message, mapped.status)
    throw error
  }
}

// یادداشت بهبود: بررسی چرخه قدیمی (N کوئری ancestor-walk) حذف شد.
// در این نسخه parentId از PATCH حذف شد چون /api/categories/[id]/move برای این
// کار وجود دارد و wouldCreateCycle از path ماتریالیزه (O(1)) استفاده می‌کند.
// جابه‌جایی والد بدون به‌روزرسانی path یک ناسازگاری دیتابیس ایجاد می‌کند.
