// Source: apps/bazaar/app/api/products/route.ts (الگوی GET/POST + محدودهٔ سازمانی)
// فاز ۲۷ کارت ۱۰ — API گروه کالا: GET درخت + POST ایجاد.
// Q6=الف+ب: skuPrefix/numericCode اختیاری؛ Q21=ب: برگ‌تنها با اعلان.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'
import { computeCategoryPath } from './path'

// ─── طرح اعتبارسنجی API (Q6: skuPrefix/numericCode اختیاری) ------------------
const postApiSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته‌بندی الزامی است'),
  parentId: z.string().trim().min(1).nullable().optional(),
  // Q6=الف+ب: nullable — گروهی که «گروه کددار» نیست پیشوند ندارد.
  skuPrefix: z.string().trim().min(1, 'پیشوند SKU نمی‌تواند خالی باشد').max(20, 'پیشوند SKU خیلی طولانی است').nullable().optional(),
  numericCode: z.number().int('کد عددی باید عدد صحیح باشد').min(0, 'کد عددی باید بین ۰ و ۹۹ باشد').max(99, 'کد عددی باید بین ۰ و ۹۹ باشد').nullable().optional(),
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
  // Q21=ب: تأیید صریح انتقال کالاهای والد در صورت داشتن کالا
  confirmRelocateItems: z.boolean().optional(),
})

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  // بدون صفحه‌بندی و بدون جستجوی سمت سرور — تعداد دسته‌بندی‌های هر سازمان کم است و
  // ساختار درختی (parentId) با صفحه‌بندی شکسته می‌شود (والد ممکن است در صفحه‌ای دیگر
  // باشد). فیلتر/جستجو سمت کلاینت روی همین لیست کامل انجام می‌شود.
  const items = await db.category.findMany({
    where: { organizationId },
    select: {
      id: true,
      organizationId: true,
      name: true,
      slug: true,
      parentId: true,
      // فاز ۲۷ کارت ۱۰: درخت نیازمند path/depth/isActive است
      path: true,
      depth: true,
      isActive: true,
      // Q6=الف+ب: coding-only fields
      skuPrefix: true,
      numericCode: true,
      // ستون‌های ارثی کارت ۰۱ (Q2=الف, Q10=الف, Q15=الف, Q4=ب)
      discountPercent: true,
      taxRatePercent: true,
      isTaxExempt: true,
      minStockQty: true,
      salesAccountId: true,
      cogsAccountId: true,
      inventoryAccountId: true,
      vatAccountId: true,
      // فاز ۱۷ بخش ج
      pricingMarkupPercent: true,
      pricingThreshold: true,
      pricingStepBelow: true,
      pricingStepAtOrAbove: true,
      isProducible: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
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

  const parsed = postApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // ─── بررسی وجود والد ─────────────────────────────────────────────────────────
  let parentRecord: { id: string; name: string; slug: string; path: string; depth: number } | null = null
  if (data.parentId) {
    parentRecord = await db.category.findFirst({
      where: { id: data.parentId, organizationId },
      select: { id: true, name: true, slug: true, path: true, depth: true },
    })
    if (!parentRecord) return jsonError('دستهٔ والد یافت نشد', 422)
  }

  // ─── Q21=ب: قاعدهٔ برگ‌تنها هنگام ایجاد گروه ──────────────────────────────
  // اگر والد کالا دارد و confirmRelocateItems واقعاً true نیست، رد می‌شود.
  // با confirmRelocateItems=true: زیرگروه «<والد> — عمومی» ساخته می‌شود،
  // کالاهای والد منتقل می‌شوند، سپس گروه درخواستی ایجاد می‌گردد.
  if (parentRecord) {
    const parentProductCount = await db.product.count({
      where: { organizationId, categoryId: parentRecord.id },
    })

    if (parentProductCount > 0 && !data.confirmRelocateItems) {
      return jsonError(
        `گروه «${parentRecord.name}» دارای ${parentProductCount} کالاست. برای افزودن زیرگروه، ابتدا کالاها باید به زیرگروه «${parentRecord.name} — عمومی» منتقل شوند. درخواست را با confirmRelocateItems: true تکرار کنید.`,
        409,
      )
    }
  }

  // ─── بررسی تکراری بودن نام ───────────────────────────────────────────────────
  // بررسی تکراری بودن بر اساس نام، نه اسلاگ — نام‌های فارسی چون ASCII ندارند به یک
  // اسلاگ تصادفی متفاوت می‌افتند (نگاه کنید به slugify در lib/api-helpers.ts)، پس دو
  // دستهٔ هم‌نام فارسی هرگز در اسلاگ برخورد نمی‌کنند و این تنها راه واقعی تشخیص است.
  const existing = await db.category.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' } },
  })
  if (existing) return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)

  // ─── یکتایی skuPrefix/numericCode (فقط اگر مقدار داده شده) ──────────────
  if (data.skuPrefix != null) {
    const conflictingPrefix = await db.category.findFirst({
      where: { organizationId, skuPrefix: data.skuPrefix },
    })
    if (conflictingPrefix) {
      return jsonError(`پیشوند SKU «${data.skuPrefix}» قبلاً برای دستهٔ «${conflictingPrefix.name}» استفاده شده است`, 409)
    }
  }
  if (data.numericCode != null) {
    const conflictingCode = await db.category.findFirst({
      where: { organizationId, numericCode: data.numericCode },
    })
    if (conflictingCode) {
      return jsonError(`کد عددی «${data.numericCode}» قبلاً برای دستهٔ «${conflictingCode.name}» استفاده شده است`, 409)
    }
  }

  const slug = slugify(data.name)

  try {
    if (parentRecord && data.confirmRelocateItems) {
      // ─── Q21=ب: تراکنش ایجاد «عمومی» + انتقال کالاها + ایجاد گروه جدید ─────
      const result = await db.$transaction(async (tx) => {
        // --- slug یکتا برای زیرگروه «— عمومی» (همان الگوی migration کارت ۰۲) ----
        const baseSlug = `${parentRecord!.slug}-omoomi`
        let generalSlug = baseSlug
        let suffix = 1
        while (await tx.category.findFirst({ where: { organizationId, slug: generalSlug } })) {
          suffix++
          generalSlug = `${baseSlug}-${suffix}`
        }

        // path/depth برای «عمومی» از computeCategoryPath (همان تراکنش)
        const generalPathResult = await computeCategoryPath(tx, parentRecord!.id)
        const generalCategory = await tx.category.create({
          data: {
            id: generalPathResult.id,
            organizationId,
            name: `${parentRecord!.name} — عمومی`,
            slug: generalSlug,
            parentId: parentRecord!.id,
            path: generalPathResult.path,
            depth: generalPathResult.depth,
            isActive: true,
            // همهٔ ستون‌های کددار/ارثی null — از والد ارث می‌برد (کارت ۰۱ §A2)
          },
        })

        // --- انتقال کالاهای والد به زیرگروه «عمومی» ----------------------------
        const movedResult = await tx.product.updateMany({
          where: { organizationId, categoryId: parentRecord!.id },
          data: { categoryId: generalCategory.id },
        })

        // --- ایجاد گروه درخواست‌شده زیر همان والد ----------------------------
        const newPathResult = await computeCategoryPath(tx, parentRecord!.id)
        const newCategory = await tx.category.create({
          data: {
            id: newPathResult.id,
            organizationId,
            name: data.name,
            slug,
            parentId: parentRecord!.id,
            path: newPathResult.path,
            depth: newPathResult.depth,
            skuPrefix: data.skuPrefix ?? null,
            numericCode: data.numericCode ?? null,
            discountPercent: data.discountPercent ?? null,
            taxRatePercent: data.taxRatePercent ?? null,
            isTaxExempt: data.isTaxExempt ?? null,
            minStockQty: data.minStockQty ?? null,
            salesAccountId: data.salesAccountId ?? null,
            cogsAccountId: data.cogsAccountId ?? null,
            inventoryAccountId: data.inventoryAccountId ?? null,
            vatAccountId: data.vatAccountId ?? null,
            pricingMarkupPercent: data.pricingMarkupPercent ?? null,
            pricingThreshold: data.pricingThreshold ?? null,
            pricingStepBelow: data.pricingStepBelow ?? null,
            pricingStepAtOrAbove: data.pricingStepAtOrAbove ?? null,
          },
        })

        return { category: newCategory, movedCount: movedResult.count, generalCategoryId: generalCategory.id }
      })

      return NextResponse.json(
        {
          success: true,
          data: {
            ...result.category,
            // شمارش منتقل‌شده‌ها برای card 11 (صفحهٔ تأیید Q3=ب)
            _movedCount: result.movedCount,
            _generalCategoryId: result.generalCategoryId,
          },
        },
        { status: 201 },
      )
    }

    // ─── مسیر عادی (والد ندارد یا والد بدون کالاست) ─────────────────────────
    const category = await db.$transaction(async (tx) => {
      const { id, path, depth } = await computeCategoryPath(tx, data.parentId ?? null)
      return tx.category.create({
        data: {
          id,
          path,
          depth,
          organizationId,
          name: data.name,
          slug,
          parentId: data.parentId ?? null,
          skuPrefix: data.skuPrefix ?? null,
          numericCode: data.numericCode ?? null,
          discountPercent: data.discountPercent ?? null,
          taxRatePercent: data.taxRatePercent ?? null,
          isTaxExempt: data.isTaxExempt ?? null,
          minStockQty: data.minStockQty ?? null,
          salesAccountId: data.salesAccountId ?? null,
          cogsAccountId: data.cogsAccountId ?? null,
          inventoryAccountId: data.inventoryAccountId ?? null,
          vatAccountId: data.vatAccountId ?? null,
          pricingMarkupPercent: data.pricingMarkupPercent ?? null,
          pricingThreshold: data.pricingThreshold ?? null,
          pricingStepBelow: data.pricingStepBelow ?? null,
          pricingStepAtOrAbove: data.pricingStepAtOrAbove ?? null,
        },
      })
    })
    return NextResponse.json({ success: true, data: category }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`دسته‌بندی با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
