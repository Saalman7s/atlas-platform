// Source: apps/bazaar/app/api/products/route.ts (الگوی GET صفحه‌بندی‌شده + POST تراکنشی)
// مدل‌های Invoice/InvoiceItem بر اساس فاز ۱ در docs/bazaar/PLAN.md — نشست دیگری هم‌زمان به اسکیما اضافه می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '../products/_helpers'
import { invoiceCreateSchema, invoiceStatusValues } from './validation'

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
  // چون قیمت/نام محصول بعداً تغییر می‌کند و فاکتور قدیمی نباید عوض شود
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
    }
  })

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const discount = Math.min(data.discount ?? 0, subtotal)
  const total = subtotal - discount
  const now = new Date()

  try {
    const invoice = await db.$transaction(async (tx) => {
      // شمارهٔ فاکتور در همان تراکنش تولید می‌شود: بزرگ‌ترین شمارهٔ فعلی همین سازمان + ۱ —
      // number روی مدل String است، پس مقایسه باید عددی باشد نه lexicographic
      const existing = await tx.invoice.findMany({ where: { organizationId }, select: { number: true } })
      const maxNumber = existing.reduce((max, inv) => Math.max(max, parseInt(inv.number, 10) || 0), 0)
      const number = String(maxNumber + 1)

      return tx.invoice.create({
        data: {
          organizationId,
          number,
          status: data.status,
          exhibitionId: data.exhibitionId || null,
          customerName: data.customerName || null,
          customerPhone: data.customerPhone || null,
          subtotal,
          discount,
          total,
          createdById: user.id,
          confirmedAt: data.status === 'CONFIRMED' ? now : null,
          items: { create: items },
        },
        include: { items: true },
      })
    })

    return NextResponse.json({ success: true, data: invoice }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('برخورد در شمارهٔ فاکتور رخ داد، دوباره تلاش کنید', 409)
    }
    throw error
  }
}
