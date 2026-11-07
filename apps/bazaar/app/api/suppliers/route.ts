// Source: apps/bazaar/app/api/brands/route.ts (الگوی GET فهرست ساده + POST findOrCreate)
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

// ⚠️ سازگاری قهقرایی: چهار صدازننده (فرم محصول، /import، /purchases،
// ثبت سریع هایپرمارکت) بدون هیچ query param این مسیر را می‌زنند و انتظار همین شکل
// قدیمی جواب را دارند — آرایهٔ تخت `{id,name}` از تأمین‌کنندگان فعال، بدون نیاز به
// نقش مدیر (اپراتور هم باید بتواند تأمین‌کننده انتخاب/بسازد). این حالت دست‌نخورده ماند.
//
// حالت مدیریت (صفحهٔ /suppliers) با فرستادن `page` صدا زده می‌شود: فهرست صفحه‌بندی‌شده،
// همهٔ فیلدها، جست‌وجو، فیلتر وضعیت، و شمار محصول/فاکتور/مانده بدهی — فقط ADMIN.
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const sp = req.nextUrl.searchParams
  const isManageMode = sp.has('page')

  if (!isManageMode) {
    const organizationId = await requireOrgId(user)
    if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

    const suppliers = await db.supplier.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json({ success: true, data: suppliers })
  }

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const search = (sp.get('search') ?? '').trim()
  const status = sp.get('status') // 'active' | 'inactive' | چیز دیگری = همه

  const where = {
    organizationId,
    ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
    ...(status === 'active' ? { isActive: true } : status === 'inactive' ? { isActive: false } : {}),
  }

  const [items, total] = await Promise.all([
    db.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.supplier.count({ where }),
  ])

  const ids = items.map((s) => s.id)
  let productCountMap = new Map<string, number>()
  let invoiceCountMap = new Map<string, number>()
  let debtMap = new Map<string, number>()

  if (ids.length > 0) {
    const [productCounts, invoiceCounts, confirmedInvoices] = await Promise.all([
      db.product.groupBy({ by: ['supplierId'], where: { organizationId, supplierId: { in: ids } }, _count: { _all: true } }),
      db.purchaseInvoice.groupBy({ by: ['supplierId'], where: { organizationId, supplierId: { in: ids } }, _count: { _all: true } }),
      // مانده بدهی فقط از فاکتورهای CONFIRMED مشتق می‌شود (همان قاعدهٔ purchase-invoices/route.ts)
      // — جمع در جاوااسکریپت انجام می‌شود، نه SQL خام، چون PaymentOut مستقیم supplierId ندارد
      // و JOIN خام برای این جمع‌بندی ساده لازم نیست.
      db.purchaseInvoice.findMany({
        where: { organizationId, supplierId: { in: ids }, status: 'CONFIRMED' },
        select: { supplierId: true, total: true, paymentsOut: { select: { amount: true } } },
      }),
    ])

    // کارت ۲۴ (فاز ۱۹): Product.supplierId اختیاری شد، پس groupBy روی آن از نظر تایپ
    // `string | null` برمی‌گرداند — حتی اینجا که `where: { supplierId: { in: ids } }`
    // عملاً محصولات بی‌تأمین‌کننده را فیلتر می‌کند (یک مقدار null هرگز با `in: string[]`
    // تطبیق نمی‌خورد). فیلتر زیر صرفاً این ضمانت زمان‌اجرا را به تایپ‌چکر هم می‌گوید.
    productCountMap = new Map(
      productCounts
        .filter((p): p is typeof p & { supplierId: string } => p.supplierId !== null)
        .map((p) => [p.supplierId, p._count._all]),
    )
    invoiceCountMap = new Map(invoiceCounts.map((p) => [p.supplierId, p._count._all]))

    for (const inv of confirmedInvoices) {
      const paid = inv.paymentsOut.reduce((sum, p) => sum + p.amount, 0)
      debtMap.set(inv.supplierId, (debtMap.get(inv.supplierId) ?? 0) + (inv.total - paid))
    }
  }

  const rows = items.map((s) => ({
    ...s,
    productCount: productCountMap.get(s.id) ?? 0,
    purchaseInvoiceCount: invoiceCountMap.get(s.id) ?? 0,
    debtBalance: debtMap.get(s.id) ?? 0,
  }))

  return NextResponse.json({
    success: true,
    data: { items: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

const bodySchema = z.object({ name: z.string().trim().min(1, 'نام فروشنده الزامی است') })

// پیوست ۱-۱: «هنگام import، فروشنده باید انتخاب یا ساخته شود» — findOrCreate بر اساس نام
// عمداً requireAdmin ندارد: اپراتور غرفهٔ نمایشگاه (نقش OPERATOR) هم باید بتواند تأمین‌کنندهٔ
// جدید بسازد، چون هایپرمارکت‌ها اغلب تأمین‌کنندهٔ جدید در همان روز نمایشگاه‌اند — هر کاربر
// واردشده به سازمان کافی است.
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

  const existing = await db.supplier.findFirst({ where: { organizationId, name: parsed.data.name } })
  if (existing) return NextResponse.json({ success: true, data: existing })

  const supplier = await db.supplier.create({ data: { organizationId, name: parsed.data.name } })
  return NextResponse.json({ success: true, data: supplier }, { status: 201 })
}
