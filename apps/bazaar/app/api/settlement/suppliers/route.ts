// گزارش تسویه با تأمین‌کننده — فاز ۴ بند ۴ (docs/bazaar/features/suppliers-and-settlement.md).
// «کنار گزارش تسویهٔ شرکت پشتیبان (app/api/settlement/route.ts) قرار بگیرد — دو روی یک سکه‌اند.»
// فقط فاکتورهای CONFIRMED؛ تخفیف هر قلم اسنپ‌شات واقعی خودش را دارد (InvoiceItem.discountAmount،
// از درصد دستهٔ همان قلم — پیوست ۱ بند ۱-۲)، پس دیگر لازم نیست بین اقلام سرشکن شود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { computeSupplierSettlementForInvoice, mergeSupplierSettlements } from '@/lib/settlement/compute-supplier-settlement'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const supplierId = sp.get('supplierId')
  const exhibitionId = sp.get('exhibitionId')
  const from = sp.get('from')
  const to = sp.get('to')

  const confirmedAtFilter: Record<string, Date> = {}
  if (from) {
    const d = new Date(from)
    if (!Number.isNaN(d.getTime())) confirmedAtFilter.gte = d
  }
  if (to) {
    const d = new Date(to)
    if (!Number.isNaN(d.getTime())) confirmedAtFilter.lte = d
  }

  const invoices = await db.invoice.findMany({
    where: {
      organizationId,
      status: 'CONFIRMED',
      ...(exhibitionId ? { exhibitionId } : {}),
      ...(Object.keys(confirmedAtFilter).length ? { confirmedAt: confirmedAtFilter } : {}),
      ...(supplierId ? { items: { some: { supplierId } } } : {}),
    },
    include: {
      items: { select: { supplierId: true, qty: true, lineTotal: true, purchaseUnitCost: true, discountAmount: true } },
      exhibition: { select: { id: true, title: true } },
    },
    orderBy: { confirmedAt: 'desc' },
  })

  const suppliers = await db.supplier.findMany({ where: { organizationId }, select: { id: true, name: true } })
  const supplierNameById = new Map(suppliers.map((s) => [s.id, s.name]))

  type InvoiceDrillRow = {
    id: string
    number: string
    confirmedAt: string | null
    exhibitionTitle: string | null
    itemCount: number
    qty: number
    debtToSupplier: number
    grossRevenue: number
    discountShare: number
    netMargin: number
  }

  const invoiceRowsBySupplier = new Map<string, InvoiceDrillRow[]>()
  const perInvoiceShares = []

  for (const invoice of invoices) {
    const shares = computeSupplierSettlementForInvoice(invoice.items)
    const filtered = supplierId ? shares.filter((s) => s.supplierId === supplierId) : shares
    if (filtered.length === 0) continue
    perInvoiceShares.push(filtered)

    for (const share of filtered) {
      const rows = invoiceRowsBySupplier.get(share.supplierId) ?? []
      rows.push({
        id: invoice.id,
        number: invoice.number,
        confirmedAt: invoice.confirmedAt ? invoice.confirmedAt.toISOString() : null,
        exhibitionTitle: invoice.exhibition?.title ?? null,
        itemCount: share.itemCount,
        qty: share.qty,
        debtToSupplier: share.debtToSupplier,
        grossRevenue: share.grossRevenue,
        discountShare: share.discountShare,
        netMargin: share.netMargin,
      })
      invoiceRowsBySupplier.set(share.supplierId, rows)
    }
  }

  const merged = mergeSupplierSettlements(perInvoiceShares)

  const supplierRows = merged
    .map((s) => ({
      supplierId: s.supplierId,
      supplierName: supplierNameById.get(s.supplierId) ?? '—',
      itemCount: s.itemCount,
      qty: s.qty,
      debtToSupplier: s.debtToSupplier,
      grossRevenue: s.grossRevenue,
      discountShare: s.discountShare,
      netMargin: s.netMargin,
      invoices: (invoiceRowsBySupplier.get(s.supplierId) ?? []).sort((a, b) =>
        (b.confirmedAt ?? '').localeCompare(a.confirmedAt ?? ''),
      ),
    }))
    .sort((a, b) => b.debtToSupplier - a.debtToSupplier)

  return NextResponse.json({
    success: true,
    data: {
      totalDebt: supplierRows.reduce((sum, s) => sum + s.debtToSupplier, 0),
      totalGrossRevenue: supplierRows.reduce((sum, s) => sum + s.grossRevenue, 0),
      totalMargin: supplierRows.reduce((sum, s) => sum + s.netMargin, 0),
      invoiceCount: invoices.length,
      suppliers: supplierRows,
    },
  })
}
