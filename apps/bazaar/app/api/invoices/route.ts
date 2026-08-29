// Source: apps/bazaar/app/api/products/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
// مدل‌های Invoice/InvoiceItem بر اساس فاز ۱ در docs/bazaar/PLAN.md — نشست دیگری هم‌زمان به اسکیما اضافه می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '../products/_helpers'
import { invoiceCreateSchema, invoiceStatusValues } from './validation'
import { applySponsorSplitAndConsume } from '@/lib/sponsor/apply-split'
import { computeCategoryDiscount, resolveItemDiscountPercent } from '@/lib/pricing/compute-sponsor-split'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = getOrgFilter(user)
  if (user.role !== 'SUPER_ADMIN' && !organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const statusParam = sp.get('status')
  const status = statusParam && (invoiceStatusValues as readonly string[]).includes(statusParam)
    ? (statusParam as (typeof invoiceStatusValues)[number])
    : undefined

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status } : {}),
  }

  const [items, total] = await Promise.all([
    db.invoice.findMany({
      where,
      include: { items: true },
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
  const organizationId = user.organizationId ?? null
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

  const productIds = Array.from(new Set(data.items.map((i) => i.productId)))

  // محصولات را بیرون از تراکنش می‌خوانیم (فقط خواندنی)، محدود به همین سازمان —
  // فروش هرگز به‌خاطر موجودی بلاک نمی‌شود، پس اینجا فقط وجود محصول بررسی می‌شود، نه stockQty.
  // دستهٔ محصول هم لازم است — پیوست ۱ بند ۱-۲: تخفیف فروشگاهی از Category.discountPercent می‌آید.
  const products = await db.product.findMany({
    where: { id: { in: productIds }, organizationId },
    include: { category: { select: { discountPercent: true } } },
  })
  const productMap = new Map(products.map((p) => [p.id, p]))

  const missing = productIds.filter((id) => !productMap.has(id))
  if (missing.length > 0) {
    return jsonError('یک یا چند محصول یافت نشد یا متعلق به این سازمان نیست', 404)
  }

  // اسنپ‌شات: unitPrice و productName همین‌جا از Product کپی می‌شوند، نه در لحظهٔ نمایش —
  // چون قیمت/نام محصول بعداً تغییر می‌کند و فاکتور قدیمی نباید عوض شود. فاز ۴ بند ۴:
  // supplierId و purchaseUnitCost هم همین‌جا اسنپ‌شات می‌شوند. پیوست ۱ بند ۱-۲: discountAmount
  // هم اسنپ‌شات همین قلم است، از درصد دستهٔ آن — بدون این، تغییر بعدی درصد دسته تسویهٔ
  // فاکتورهای گذشته را هم عوض می‌کرد.
  const items = data.items.map((item) => {
    const product = productMap.get(item.productId)!
    const unitPrice = product.price ?? 0
    const lineTotal = unitPrice * item.qty
    // ترتیب حل‌شدن تخفیف: درصد خودِ محصول اگر تنظیم شده، وگرنه درصد دستهٔ آن (کارت اضافه‌شده)
    const effectivePercent = resolveItemDiscountPercent(product.discountPercent, product.category.discountPercent)
    return {
      productId: product.id,
      productName: product.name,
      barcodeScanned: item.barcodeScanned || null,
      unitPrice,
      qty: item.qty,
      lineTotal,
      discountAmount: computeCategoryDiscount(lineTotal, effectivePercent),
      supplierId: product.supplierId,
      purchaseUnitCost: product.purchasePrice ?? 0,
      // پایهٔ مشمول طرح فقط اقلام دارای تخفیف — گام ۲ پیوست ۱ بند ۱-۳. از درصد مؤثر
      // (effectivePercent)، نه خودِ دسته، تا با پیش‌نمایش سمت کلاینت (که فقط درصد نهایی
      // را می‌بیند، نه این‌که از محصول آمده یا دسته) دقیقاً یکی بماند.
      planEligible: effectivePercent > 0,
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const discount = Math.min(data.discount ?? 0, subtotal)
  const total = subtotal - discount

  // تخفیف فروشگاهی (پیوست ۱ بند ۱-۱): مستقل از طرح شرکت پشتیبان است — مشتری آزاد هم
  // می‌گیرد، همیشه اعمال می‌شود، نه فقط برای فروش‌های مرتبط با نمایشگاه.
  const categoryDiscountTotal = items.reduce((sum, item) => sum + item.discountAmount, 0)
  const planEligibleBase = items.filter((item) => item.planEligible).reduce((sum, item) => sum + item.lineTotal, 0)
  const now = new Date()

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
