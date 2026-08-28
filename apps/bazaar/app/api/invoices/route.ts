// Source: apps/bazaar/app/api/products/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
// مدل‌های Invoice/InvoiceItem بر اساس فاز ۱ در docs/bazaar/PLAN.md — نشست دیگری هم‌زمان به اسکیما اضافه می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '../products/_helpers'
import { invoiceCreateSchema, invoiceStatusValues } from './validation'
import { applySponsorSplitAndConsume, defaultSplitWithoutSponsor } from '@/lib/sponsor/apply-split'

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
  // فروش هرگز به‌خاطر موجودی بلاک نمی‌شود، پس اینجا فقط وجود محصول بررسی می‌شود، نه stockQty
  const products = await db.product.findMany({ where: { id: { in: productIds }, organizationId } })
  const productMap = new Map(products.map((p) => [p.id, p]))

  const missing = productIds.filter((id) => !productMap.has(id))
  if (missing.length > 0) {
    return jsonError('یک یا چند محصول یافت نشد یا متعلق به این سازمان نیست', 404)
  }

  // اسنپ‌شات: unitPrice و productName همین‌جا از Product کپی می‌شوند، نه در لحظهٔ نمایش —
  // چون قیمت/نام محصول بعداً تغییر می‌کند و فاکتور قدیمی نباید عوض شود. فاز ۴ بند ۴:
  // supplierId و purchaseUnitCost هم همین‌جا اسنپ‌شات می‌شوند — بدون این، import بعدی که
  // purchasePrice محصول را عوض می‌کند، تسویهٔ فاکتورهای گذشته را هم عوض می‌کرد.
  const items = data.items.map((item) => {
    const product = productMap.get(item.productId)!
    const unitPrice = product.price ?? 0
    return {
      productId: product.id,
      productName: product.name,
      barcodeScanned: item.barcodeScanned || null,
      unitPrice,
      qty: item.qty,
      lineTotal: unitPrice * item.qty,
      supplierId: product.supplierId,
      purchaseUnitCost: product.purchasePrice ?? 0,
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const discount = Math.min(data.discount ?? 0, subtotal)
  const total = subtotal - discount
  const now = new Date()

  // تقسیم پرداخت با شرکت پشتیبان (فاز ۳ بخش ب) — مبنا `total` است: مبلغ فاکتور پس از
  // تخفیف دستی اپراتور (فیلد discount)، پیش از تخفیف ۲۰٪ ما. فقط وقتی فاکتور مستقیم
  // CONFIRMED ثبت شود اعمال می‌شود؛ پیش‌فاکتور (DRAFT) دست‌نخورده می‌ماند (بند ب-۳).
  const exhibitionId = data.exhibitionId || null
  const sponsorCompanyId = data.sponsorCompanyId || null
  const nationalId = data.nationalId || null
  const wantsSponsorSplit = data.status === 'CONFIRMED' && Boolean(exhibitionId) && Boolean(sponsorCompanyId)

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
        // ممکن نیست. اگر کد ملی داده نشده، شرکت شریک نیست ولی تخفیف ما طبق تصمیم سعید
        // همچنان روی همان قرارداد اعمال می‌شود (defaultSplitWithoutSponsor).
        let sponsorFields = { beneficiaryId: null as string | null, sponsorAmount: 0, customerAmount: total, discountAmount: 0, eligibleAmount: 0 }
        if (wantsSponsorSplit && exhibitionId && sponsorCompanyId) {
          if (nationalId) {
            const split = await applySponsorSplitAndConsume(tx, {
              organizationId,
              exhibitionId,
              sponsorCompanyId,
              nationalId,
              invoiceTotal: total,
            })
            if (split) sponsorFields = split
          } else {
            const agreement = await tx.sponsorAgreement.findFirst({
              where: {
                organizationId,
                sponsorCompanyId,
                isActive: true,
                OR: [{ exhibitionId }, { exhibitionId: null }],
              },
              orderBy: [{ exhibitionId: 'desc' }],
            })
            if (agreement) {
              const noSponsor = defaultSplitWithoutSponsor(total, agreement.discountPercent)
              sponsorFields = { beneficiaryId: null, sponsorAmount: 0, eligibleAmount: 0, ...noSponsor }
            }
          }
        }

        return tx.invoice.create({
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
            customerAmount: sponsorFields.customerAmount,
            discountAmount: sponsorFields.discountAmount,
            eligibleAmount: sponsorFields.eligibleAmount,
            items: { create: items },
          },
          include: { items: true },
        })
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
