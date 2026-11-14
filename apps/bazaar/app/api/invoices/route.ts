// Source: apps/bazaar/app/api/products/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
// مدل‌های Invoice/InvoiceItem بر اساس فاز ۱ در docs/bazaar/PLAN.md — نشست دیگری هم‌زمان به اسکیما اضافه می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { invoiceCreateSchema, invoiceStatusValues } from './validation'
import { applySponsorSplitAndConsume, linkBeneficiaryWithoutConsuming } from '@/lib/sponsor/apply-split'
import { computeCategoryDiscount } from '@/lib/pricing/compute-sponsor-split'
import { resolveEffectiveDiscount } from '@/lib/pricing/resolve-effective-discount'
import { resolveInvoiceItemCost } from '@/lib/pricing/resolve-invoice-item-cost'
import { canSubmitFreebieLines, resolveFreebieLine } from '@/lib/pricing/freebie-line'
import { getOrgCampaigns } from '@/lib/pricing/active-campaigns.server'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { endOfTehranDay, startOfTehranDay, tehranDateRangeToUtc } from '@/lib/reports/date-range'
import { ensureOpenShift } from '@/lib/shift/ensure-open-shift'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  // فاز ۱۳: خواندن و نوشتن هم‌مرزند — هر دو از `requireOrgId` می‌آیند که برای SUPER_ADMIN
  // «سازمان فعال» (سوییچ سازمان) را برمی‌گرداند، نه همهٔ سازمان‌ها. پیش از فاز ۱۳ این‌جا
  // عمداً `getOrgFilter` (که وقتی null برمی‌گرداند یعنی «همه») استفاده نمی‌شد، چون نوشتن
  // به یک سازمان مقید بود و خواندنِ بازتر باعث می‌شد فرم مرجوعی و فهرست فاکتورها، فاکتورهای
  // فروشگاه دیگر را هم نشان دهند. حالا هر دو تابع یک چیز برمی‌گردانند، پس این تمایز لازم نیست.
  const organizationId = await requireOrgId(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const statusParam = sp.get('status')
  const status = statusParam && (invoiceStatusValues as readonly string[]).includes(statusParam)
    ? (statusParam as (typeof invoiceStatusValues)[number])
    : undefined

  // صفحهٔ فاکتورها: جست‌وجو روی شمارهٔ فاکتور، نام و موبایل مشتری. اپراتور معمولاً
  // شمارهٔ روی فیش را دارد، ولی گاهی فقط اسم یا شمارهٔ مشتری.
  const q = (sp.get('q') ?? '').trim()
  // بازهٔ تاریخ به شکل YYYY-MM-DD می‌آید (خروجی JalaliDatePicker). تبدیل به UTC این‌جا
  // انجام می‌شود، نه در کلاینت — تلهٔ تایم‌زون تهران یک بار در lib/reports/date-range.ts
  // حل شده و نباید در دو جا تکرار شود.
  const from = sp.get('from')
  const to = sp.get('to')
  const createdAt =
    from && to
      ? tehranDateRangeToUtc(from, to)
      : from
        ? { gte: startOfTehranDay(new Date(from)) }
        : to
          ? { lte: endOfTehranDay(new Date(to)) }
          : undefined

  const where = {
    organizationId,
    ...(status ? { status } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(q
      ? {
          OR: [
            { number: { contains: q } },
            { customerName: { contains: q, mode: 'insensitive' as const } },
            { customerPhone: { contains: q } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.invoice.findMany({
      where,
      include: {
        items: true,
        // فهرست باید نشان دهد پرداخت شده یا نه — بدون این، اپراتور باید هر فاکتور را باز کند
        payments: { select: { id: true, method: true, amount: true, status: true } },
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.invoice.count({ where }),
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

  // مرز چندمستأجری: organizationId همیشه از سشن می‌آید، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = invoiceCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // فاز ۶ (users-and-permissions): «اپراتور نتواند قیمت را تغییر دهد». تخفیف دستی روی کل
  // فاکتور عملاً تغییر قیمت است؛ همین گیت پایین‌تر برای آن هم استفاده می‌شود. فاز ۱۹ پ۳
  // کارت ۱۷: قلم اشانتیون هم یک تغییر قیمت است (unitPrice را به‌جای محصول صفر می‌کند)،
  // پس همان گیت — پیش از هر خوانش محصول/کمپین، تا درخواست غیرمجاز زودتر رد شود.
  const isManager = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
  if (!canSubmitFreebieLines(data.items, isManager)) {
    return jsonError('ثبت قلم اشانتیون فقط با نقش مدیر ممکن است', 403)
  }

  const productIds = Array.from(new Set(data.items.map((i) => i.productId)))

  // محصولات را بیرون از تراکنش می‌خوانیم (فقط خواندنی)، محدود به همین سازمان —
  // فروش هرگز به‌خاطر موجودی بلاک نمی‌شود، پس اینجا فقط وجود محصول بررسی می‌شود، نه stockQty.
  // دستهٔ محصول هم لازم است — پیوست ۱ بند ۱-۲: تخفیف فروشگاهی از Category.discountPercent می‌آید.
  // کمپین‌های سازمان هم همین‌جا با هم خوانده می‌شوند (فیچر «کمپین قیمت جشنواره») — اولویت
  // تخفیف هر قلم را resolveEffectiveDiscount با «الان»ِ سرور (نه کلاینت) تعیین می‌کند.
  const [products, campaigns] = await Promise.all([
    db.product.findMany({
      where: { id: { in: productIds }, organizationId },
      include: { category: { select: { discountPercent: true, path: true } } },
    }),
    getOrgCampaigns(organizationId),
  ])
  const productMap = new Map(products.map((p) => [p.id, p]))
  const now = new Date()

  const missing = productIds.filter((id) => !productMap.has(id))
  if (missing.length > 0) {
    return jsonError('یک یا چند کالا یافت نشد یا متعلق به این سازمان نیست', 404)
  }

  // اسنپ‌شات: unitPrice و productName همین‌جا از Product کپی می‌شوند، نه در لحظهٔ نمایش —
  // چون قیمت/نام محصول بعداً تغییر می‌کند و فاکتور قدیمی نباید عوض شود. فاز ۴ بند ۴:
  // supplierId و purchaseUnitCost هم همین‌جا اسنپ‌شات می‌شوند. پیوست ۱ بند ۱-۲: discountAmount
  // هم اسنپ‌شات همین قلم است — از کمپین فعال اگر بود، وگرنه از درصد محصول/دسته — بدون این،
  // تغییر بعدی کمپین یا درصد دسته تسویهٔ فاکتورهای گذشته را هم عوض می‌کرد.
  //
  // 🔴 کارت ۱۸ فاز ۱۷: purchaseUnitCost دیگر مستقیم از product.purchasePrice نمی‌آید —
  // کالای فقط‌تولیدی هیچ‌وقت purchasePrice ندارد (فقط currentUnitCost) و با فرمول قدیمی
  // بهای صفر می‌فروخت. resolveInvoiceItemCost همان مبنای resolveCostBasis را می‌خواند.
  const items = data.items.map((item) => {
    const product = productMap.get(item.productId)!
    const unitPrice = product.price ?? 0
    const lineTotal = unitPrice * item.qty
    // اولویت: کمپین فعال > تخفیف محصول > تخفیف دسته (docs/bazaar/features/price-campaigns.md)
    const discount = resolveEffectiveDiscount({
      productPrice: product.price,
      productDiscountPercent: product.discountPercent,
      categoryId: product.categoryId,
      categoryPath: product.category.path,
      categoryDiscountPercent: product.category.discountPercent ?? 0, // card 27: until card 06's fold
      campaigns,
      now,
    })
    // فاز ۱۹ پ۳ کارت ۱۷: قلم اشانتیونِ مشتری — چهار فیلد قیمتی و planEligible را
    // resolveFreebieLine صفر/نادرست می‌کند؛ purchaseUnitCost (ق۱۰) همیشه دست‌نخورده
    // می‌ماند، چون بهای واقعی هنوز از موجودی کم می‌شود، فقط قیمت فروش صفر است.
    const resolved = resolveFreebieLine(Boolean(item.isFreebie), {
      unitPrice,
      lineTotal,
      discountAmount: computeCategoryDiscount(lineTotal, discount.effectivePercent),
      discountLabel: discount.label,
      // پایهٔ مشمول طرح فقط اقلام دارای تخفیف — گام ۲ پیوست ۱ بند ۱-۳. از درصد مؤثر
      // (discount.effectivePercent)، نه خودِ دسته، تا با پیش‌نمایش سمت کلاینت (که فقط درصد
      // نهایی را می‌بیند، نه این‌که از کمپین/محصول/دسته آمده) دقیقاً یکی بماند.
      planEligible: discount.effectivePercent > 0,
      purchaseUnitCost: resolveInvoiceItemCost(product),
    })
    return {
      productId: product.id,
      productName: product.name,
      barcodeScanned: item.barcodeScanned || null,
      qty: item.qty,
      // کارت ۲۴b: محصول بی‌تأمین‌کننده = کالای خود فروشگاه. قلم فاکتور بی‌تأمین‌کننده
      // می‌ماند و در هیچ تسویهٔ تأمین‌کننده‌ای شمرده نمی‌شود (ق۱۰ همان الگو: null یعنی
      // «این بُعد اصلاً معنا ندارد»، نه یک مقدار نامعلوم).
      supplierId: product.supplierId ?? null,
      ...resolved,
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  // فاز ۶ (users-and-permissions): «اپراتور نتواند قیمت را تغییر دهد». تخفیف دستی روی کل
  // فاکتور عملاً تغییر قیمت است. صفحهٔ فروش این فیلد را برای اپراتور اصلاً نشان نمی‌دهد،
  // ولی پنهان‌کردن در UI کنترل دسترسی نیست — یک POST مستقیم هم باید رد شود. (isManager
  // بالاتر، پیش از خوانش محصول، برای گیت مشابه قلم اشانتیون محاسبه شده.)
  const requestedDiscount = data.discount ?? 0
  if (requestedDiscount > 0 && !isManager) {
    return jsonError('اعمال تخفیف دستی روی فاکتور فقط با نقش مدیر ممکن است', 403)
  }
  const discount = Math.min(requestedDiscount, subtotal)
  const total = subtotal - discount

  // تخفیف فروشگاهی (پیوست ۱ بند ۱-۱): مستقل از طرح شرکت پشتیبان است — مشتری آزاد هم
  // می‌گیرد، همیشه اعمال می‌شود، نه فقط برای فروش‌های مرتبط با نمایشگاه.
  const categoryDiscountTotal = items.reduce((sum, item) => sum + item.discountAmount, 0)
  const planEligibleBase = items.filter((item) => item.planEligible).reduce((sum, item) => sum + item.lineTotal, 0)

  // بند ب-۳: فقط وقتی فاکتور مستقیم CONFIRMED ثبت شود و نمایشگاه/شرکت/کد ملی هر سه معلوم
  // باشند سهم شرکت مصرف می‌شود؛ پیش‌فاکتور (DRAFT) دست‌نخورده می‌ماند.
  const exhibitionId = data.exhibitionId || null
  const sponsorCompanyId = data.sponsorCompanyId || null
  const nationalId = data.nationalId || null
  const wantsSponsorConsumption =
    data.status === 'CONFIRMED' && Boolean(exhibitionId) && Boolean(sponsorCompanyId) && Boolean(nationalId)

  // تولید شمارهٔ فاکتور با تلاش مجدد. دو نکته:
  // ۱) MAX را دیتابیس حساب می‌کند نه جاوااسکریپت — خواندن همهٔ فاکتورهای سازمان برای
  //    گرفتن بیشینه، سر نمایشگاه با هزاران فاکتور یعنی اسکن کل جدول در هر فروش.
  //    number روی مدل String است پس CAST عددی لازم است (ترتیب لغوی «۱۰» را کوچک‌تر از «۹» می‌داند).
  // ۲) ایزولاسیون پیش‌فرض پستگرس Read Committed است، پس دو فروش هم‌زمان می‌توانند یک
  //    بیشینه بخوانند و هر دو شمارهٔ یکسان بسازند؛ قید @@unique([organizationId, number])
  //    یکی را با P2002 رد می‌کند. قبلاً این خطا به اپراتور برگردانده می‌شد («دوباره تلاش کنید») —
  //    یعنی کار دستی سر شلوغی. حالا خودِ سرور تا ۵ بار دوباره تلاش می‌کند.
  const MAX_ATTEMPTS = 5
  let lastConflict: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const invoice = await db.$transaction(async (tx) => {
        // قفل مشورتی پستگرس، محدود به همین سازمان: تا پایان تراکنش نگه داشته می‌شود،
        // پس تولید شماره واقعاً سریالایز می‌شود. بدون این، تلاش مجددِ تنها کافی نبود —
        // در تست واقعی با ۸ فروش هم‌زمان، ۲ مورد حتی بعد از ۵ بار تلاش هم شکست می‌خورد،
        // چون همهٔ رقبا مدام همان MAX را می‌خوانند و دوباره به هم می‌خورند.
        // سازمان‌های مختلف روی قفل هم بند نمی‌آیند (کلید قفل از organizationId می‌آید).
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId}))`

        // شیفت دیگر دستی باز نمی‌شود (۱۴۰۵/۰۶/۱۲): همین اولین فاکتور/پیش‌فاکتور روز آن را
        // باز می‌کند و شیفتِ جامانده از روز قبل را در پایان روزِ خودش می‌بندد. پرداخت‌های
        // بعدیِ همین فاکتور به همین شیفت می‌چسبند.
        await ensureOpenShift(tx, { organizationId, userId: user.id, now })

        const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
          SELECT MAX(CAST("number" AS BIGINT)) AS max
          FROM "Invoice"
          WHERE "organizationId" = ${organizationId}
            AND "number" ~ '^[0-9]+$'
        `
        const number = String(Number(rows[0]?.max ?? 0) + 1)

        // بند ب-۴: قفل هم‌زمانی روی (نمایشگاه، کد ملی) — نه سازمان — داخل همین تراکنش،
        // بعد از قفل شمارهٔ فاکتور. هر دو تراکنش همیشه به همین ترتیب قفل می‌گیرند، پس ددلاک
        // ممکن نیست. تخفیف دستهٔ کالا (categoryDiscountTotal) مستقل از طرح همیشه اعمال
        // شده؛ این‌جا فقط سهم شرکت (اگر کد ملی/شرکت/نمایشگاه هر سه بود) اضافه می‌شود.
        let sponsorFields = { beneficiaryId: null as string | null, sponsorAmount: 0, eligibleAmount: 0 }
        if (wantsSponsorConsumption && exhibitionId && sponsorCompanyId && nationalId) {
          const split = await applySponsorSplitAndConsume(tx, {
            organizationId,
            exhibitionId,
            sponsorCompanyId,
            nationalId,
            invoice: { total, discountAmount: categoryDiscountTotal, planEligibleBase },
          })
          if (split) sponsorFields = split
        } else if (data.status === 'DRAFT' && exhibitionId && sponsorCompanyId && nationalId) {
          // پیش‌فاکتور: کد ملی فقط **ثبت** می‌شود تا «اصلاح/ادامه خرید» بتواند برش گرداند.
          // سقف مصرف نمی‌شود — بند ب-۳ دست‌نخورده است (۱۴۰۵/۰۶/۱۲).
          sponsorFields.beneficiaryId = await linkBeneficiaryWithoutConsuming(tx, {
            organizationId,
            exhibitionId,
            sponsorCompanyId,
            nationalId,
          })
        }
        const customerAmount = total - categoryDiscountTotal - sponsorFields.sponsorAmount

        const created = await tx.invoice.create({
          data: {
            organizationId,
            number,
            status: data.status,
            exhibitionId,
            customerName: data.customerName || null,
            customerPhone: data.customerPhone || null,
            subtotal,
            discount,
            total,
            createdById: user.id,
            confirmedAt: data.status === 'CONFIRMED' ? now : null,
            beneficiaryId: sponsorFields.beneficiaryId,
            sponsorAmount: sponsorFields.sponsorAmount,
            customerAmount,
            discountAmount: categoryDiscountTotal,
            eligibleAmount: sponsorFields.eligibleAmount,
            items: { create: items.map(({ planEligible: _planEligible, ...item }) => item) },
          },
          include: { items: true },
        })

        // فاز ۱۰ بند ۳: فروش موجودی را کم می‌کند — فقط وقتی فاکتور مستقیم CONFIRMED ثبت
        // می‌شود (پیش‌فاکتور DRAFT هنوز چیزی را کم نمی‌کند، تا تبدیل بعدی در PATCH).
        // فروش هرگز به‌خاطر موجودی بلاک نمی‌شود — moveی به‌ازای هر قلم، بدون هیچ چک موجودی.
        if (data.status === 'CONFIRMED') {
          for (const item of created.items) {
            await applyStockMove(tx, {
              organizationId,
              productId: item.productId,
              type: 'SALE',
              qty: -item.qty,
              invoiceId: created.id,
              createdById: user.id,
            })
          }
        }

        return created
      })

      return NextResponse.json({ success: true, data: invoice }, { status: 201 })
    } catch (error: any) {
      if (error.code === 'P2002') {
        lastConflict = error
        continue
      }
      throw error
    }
  }

  console.error('[invoices] شمارهٔ یکتا پس از %d تلاش تولید نشد', MAX_ATTEMPTS, lastConflict)
  return jsonError('ثبت فاکتور به‌دلیل تراکم هم‌زمان ناموفق بود، دوباره تلاش کنید', 409)
}
