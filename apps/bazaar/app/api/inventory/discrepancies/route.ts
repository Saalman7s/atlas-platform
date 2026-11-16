// فاز ۱۹ — دفتر مغایرت انبار: فهرست (پ۷ الف، پ۱۰ ب).
// کپی از: apps/bazaar/app/api/inventory/count/route.ts (همان chain دسترسی،
// همان صفحه‌بندی، همان envelope) — فقط خواندن، بدون POST/PATCH/DELETE.
// نوشتن نتیجهٔ بررسی کارت ۰۷ است (resolve sub-route)؛ کارت‌های ۰۵ و ۰۷
// به‌صورت موازی در یک wave هستند.
//
// سه شکل پاسخ:
//  ۱. GET /api/inventory/discrepancies?countOnly=1
//     → { success, data: { openCount } }
//  ۲. GET /api/inventory/discrepancies[?page&limit&search&status&source&resolutionKind&productId]
//     → { success, data: { items, pagination } }
//  ۳. GET /api/inventory/discrepancies/[id]  ← فایل [id]/route.ts
//     → { success, data: { ...row, product, resolverName, productionOrderId? } }
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'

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

  // ─── شمارندهٔ داشبورد (کارت ۱۶) — کم‌هزینه، بدون صفحه‌بندی ───────────────
  if (sp.get('countOnly') === '1') {
    const openCount = await db.inventoryDiscrepancy.count({
      where: { organizationId, status: 'OPEN' },
    })
    return NextResponse.json({ success: true, data: { openCount } })
  }

  // ─── فهرست صفحه‌بندی‌شده ─────────────────────────────────────────────────
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') ?? '50')))
  const search = sp.get('search')?.trim() ?? ''
  const statusFilter = sp.get('status') as 'OPEN' | 'RESOLVED' | null
  const sourceFilter = sp.get('source') as 'PRODUCTION_SHORTAGE' | 'STOCK_COUNT' | null
  const resolutionKindFilter = sp.get('resolutionKind') as string | null
  const productId = sp.get('productId') ?? undefined

  const where = {
    organizationId,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(sourceFilter ? { source: sourceFilter } : {}),
    ...(resolutionKindFilter ? { resolutionKind: resolutionKindFilter as never } : {}),
    ...(productId ? { productId } : {}),
    ...(search
      ? {
          product: { name: { contains: search, mode: 'insensitive' as const } },
        }
      : {}),
  }

  const [rows, total] = await Promise.all([
    db.inventoryDiscrepancy.findMany({
      where,
      select: {
        id: true,
        source: true,
        qty: true,
        systemQtyAtDiscovery: true,
        status: true,
        resolutionKind: true,
        resolvedAt: true,
        productionInputId: true,
        createdAt: true,
        // فاز ۲۷ کارت ۲۲ (Q32=الف): دفتر مغایرت پارتیِ هر ردیف را نشان می‌دهد —
        // `batch: null` یعنی مغایرت سطح‌کالا/بدون ردیابی (کامنت schema.prisma، ستون کارت ۰۵).
        batchId: true,
        batch: { select: { id: true, batchNo: true, isUnknown: true } },
        product: { select: { id: true, name: true, unit: true, unitCode: true } },
        resolvedBy: { select: { name: true } },
      },
      // حسابرس صفحه را می‌گشاید تا ببیند چه باز است — OPEN اول، بعد جدیدترین
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.inventoryDiscrepancy.count({ where }),
  ])

  // ─── productionOrderId را با یک کوئری دوم دریافت کنید ─────────────────────
  // ق۱ پک: productionInputId عمداً بدون @relation است؛ join از طریق Prisma وجود
  // ندارد — باید با کوئری مستقل کلید productionOrderId را پیدا کنیم.
  const inputIds = rows
    .map((r) => r.productionInputId)
    .filter((id): id is string => id !== null && id !== undefined)

  let inputToOrderMap: Record<string, string> = {}
  if (inputIds.length > 0) {
    const inputs = await db.productionInput.findMany({
      where: { id: { in: inputIds } },
      select: { id: true, productionOrderId: true },
    })
    for (const inp of inputs) {
      inputToOrderMap[inp.id] = inp.productionOrderId
    }
  }

  const items = rows.map((r) => ({
    id: r.id,
    source: r.source,
    qty: r.qty,
    systemQtyAtDiscovery: r.systemQtyAtDiscovery,
    status: r.status,
    resolutionKind: r.resolutionKind,
    resolvedAt: r.resolvedAt,
    createdAt: r.createdAt,
    product: r.product,
    batchId: r.batchId ?? null,
    batch: r.batch ? { id: r.batch.id, batchNo: r.batch.batchNo, isUnknown: r.batch.isUnknown } : null,
    productionInputId: r.productionInputId ?? null,
    productionOrderId:
      r.productionInputId != null ? (inputToOrderMap[r.productionInputId] ?? null) : null,
    resolverName: r.resolvedBy?.name ?? null,
  }))

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}
