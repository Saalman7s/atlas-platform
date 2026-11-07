// فاز ۱۰ بند ۵ (docs/bazaar/features/inventory.md): شمارش و اصلاح موجودی.
// الگو: apps/bazaar/app/api/returns/route.ts (GET صفحه‌بندی‌شده + POST تراکنشی، همان
// سطح دسترسی ADMIN/SUPER_ADMIN — فاز ۶ هنوز نیامده).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { computeAdjustment } from '@/lib/inventory/compute-adjustment'
import { openStockCountDiscrepancy, resolveCountAdjustmentUnitCost } from '@/lib/inventory/count-discrepancy'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') ?? '50')))
  const search = sp.get('search')?.trim() ?? ''
  const categoryId = sp.get('categoryId') ?? undefined
  const supplierId = sp.get('supplierId') ?? undefined

  const where = {
    isActive: true,
    organizationId,
    ...(categoryId ? { categoryId } : {}),
    ...(supplierId ? { supplierId } : {}),
    ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
  }

  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        sku: true,
        unit: true,
        stockQty: true,
        trackInventory: true,
        category: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

const adjustmentItemSchema = z.object({
  productId: z.string().min(1),
  countedQty: z.int().min(0, 'موجودی شمرده‌شده نمی‌تواند منفی باشد'),
})

const adjustmentSubmitSchema = z.object({
  note: z.string().trim().min(1, 'توضیح اصلاح اجباری است'),
  items: z.array(adjustmentItemSchema).min(1, 'حداقل یک کالا باید شمارش شده باشد'),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = adjustmentSubmitSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // یک «الان» واحد پیش از باز شدن تراکنش — نه داخل حلقه — تا همهٔ ردیف‌های این شمارش
  // (چند کالایی) در یک دوره بمانند حتی اگر تراکنش از نیمه‌شب مرز فصل بگذرد؛ `StockMove`
  // ستون تاریخ رویداد ندارد، پس دورهٔ اصلاح همان لحظهٔ نوشتن است (ق۳ پک).
  const now = new Date()

  try {
    const result = await db.$transaction(async (tx) => {
      // محافظ دورهٔ بسته، اولین دستور داخل تراکنش و پیش از هر خوانش/نوشتن (ق۱۲ پک).
      await assertPeriodOpen(tx, organizationId, now)

      const applied: { productId: string; from: number; to: number; qty: number }[] = []

      for (const item of data.items) {
        // موجودی سیستمی همین لحظه (نه مقداری که کاربر موقع بازکردن صفحه دید) —
        // بین باز کردن صفحه و ثبت ممکن است فروش دیگری موجودی را عوض کرده باشد.
        const product = await tx.product.findFirst({
          where: { id: item.productId, organizationId },
          select: { stockQty: true },
        })
        if (!product) throw new Error(`کالا با شناسهٔ ${item.productId} یافت نشد`)

        const systemQty = product.stockQty ?? 0
        const diff = computeAdjustment(systemQty, item.countedQty)
        if (!diff.hasDifference) continue

        // فقط جهت ورودی (شمارش بیشتر از سیستم، diff.qty > 0) بها می‌گیرد — OQ-2 الف
        // (PACK.md ۱۴۰۵/۰۸/۰۱): میانگین موزون متحرک همان کالا در همین لحظه (کارت ۰۴).
        // جهت خروج همیشه null می‌ماند و کامنت دلیلش را می‌گوید، نه این‌جا: valueStockAt
        // فقط حرکت‌های qty>0 را در میانگین می‌خواند، پس عددی روی خروج گذاشتن تزئینی
        // می‌شد که یک خوانندهٔ بعدی اشتباه آن را مبنای بها می‌گرفت (سند کارت ۰۶).
        const unitCost = diff.qty > 0
          ? await resolveCountAdjustmentUnitCost(tx, organizationId, item.productId, now)
          : null

        const newQty = await applyStockMove(tx, {
          organizationId,
          productId: item.productId,
          type: 'ADJUSTMENT',
          qty: diff.qty,
          unitCost,
          note: data.note,
          createdById: user.id,
        })

        // ردیف دفتر مغایرت — علامت طبق قرارداد ق۲ پک: مثبت = کسری، منفی = اضافه، یعنی
        // دقیقاً عکسِ diff.qty (که «ورودی اصلاحی چقدر» را علامت می‌زند، نه «کسری چقدر»).
        // stockMoveId=null: applyStockMove فقط stockQty را برمی‌گرداند، نه شناسهٔ حرکت —
        // apply-stock-move.ts مال این کارت نیست (جدول مالکیت PACK)، پس لینک را کارت ۰۷
        // (resolver) بعداً پر می‌کند (count-discrepancy.ts، کامنت بالای openStockCountDiscrepancy).
        await openStockCountDiscrepancy(tx, {
          organizationId,
          productId: item.productId,
          qty: -diff.qty,
          systemQtyAtDiscovery: systemQty,
          stockMoveId: null,
          createdById: user.id,
        })

        applied.push({ productId: item.productId, from: systemQty, to: newQty, qty: diff.qty })
      }

      return applied
    })

    return NextResponse.json({ success: true, data: { applied: result } })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'اصلاح'), 409)
    }
    throw err
  }
}
