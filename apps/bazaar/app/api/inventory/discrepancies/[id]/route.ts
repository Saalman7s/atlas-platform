// فاز ۱۹ — دفتر مغایرت انبار: جزئیات یک ردیف (پ۷ الف، پ۱۰ ب).
// کپی از: apps/bazaar/app/api/assets/[id]/route.ts (شکل [id] route، GET تنها)
// فقط GET — نوشتن نتیجهٔ بررسی کارت ۰۷ است (resolve sub-route)؛ کارت‌های ۰۵ و ۰۷
// به‌صورت موازی در یک wave هستند، بنابراین این فایل write-free می‌ماند.
//
// مرز چند-مستأجری: organizationId را فقط از session می‌خوانیم — هرگز از query string
// (requireOrgId / getOrgFilter — همان الگوی هر route دیگری در این اپ).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  const row = await db.inventoryDiscrepancy.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      source: true,
      qty: true,
      systemQtyAtDiscovery: true,
      status: true,
      resolutionKind: true,
      resolutionNote: true,
      resolvedById: true,
      resolvedAt: true,
      productionInputId: true,
      stockMoveId: true,
      expenseDocId: true,
      purchaseInvoiceId: true,
      createdById: true,
      createdAt: true,
      // فاز ۲۷ کارت ۲۲ (Q32=الف): پارتیِ همین ردیف مغایرت.
      batchId: true,
      batch: { select: { id: true, batchNo: true, isUnknown: true, expiresAt: true } },
      product: { select: { id: true, name: true, unit: true, unitCode: true } },
      resolvedBy: { select: { name: true } },
    },
  })

  if (!row) return jsonError('مغایرت یافت نشد', 404)

  // ─── productionOrderId با کوئری مستقل ────────────────────────────────────
  // ق۱ پک: productionInputId عمداً بدون @relation است — یک include کافی نیست.
  let productionOrderId: string | null = null
  if (row.productionInputId) {
    const inp = await db.productionInput.findFirst({
      where: { id: row.productionInputId },
      select: { productionOrderId: true },
    })
    productionOrderId = inp?.productionOrderId ?? null
  }

  return NextResponse.json({
    success: true,
    data: {
      id: row.id,
      source: row.source,
      qty: row.qty,
      systemQtyAtDiscovery: row.systemQtyAtDiscovery,
      status: row.status,
      resolutionKind: row.resolutionKind,
      resolutionNote: row.resolutionNote,
      resolvedAt: row.resolvedAt,
      resolverName: row.resolvedBy?.name ?? null,
      batchId: row.batchId ?? null,
      batch: row.batch
        ? { id: row.batch.id, batchNo: row.batch.batchNo, isUnknown: row.batch.isUnknown, expiresAt: row.batch.expiresAt }
        : null,
      productionInputId: row.productionInputId ?? null,
      productionOrderId,
      stockMoveId: row.stockMoveId ?? null,
      expenseDocId: row.expenseDocId ?? null,
      purchaseInvoiceId: row.purchaseInvoiceId ?? null,
      createdById: row.createdById,
      createdAt: row.createdAt,
      product: row.product,
    },
  })
}
