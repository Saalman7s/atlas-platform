/**
 * تسویه با تأمین‌کننده — فاز ۴ بند ۴ (docs/bazaar/features/suppliers-and-settlement.md).
 *
 *   بدهی به تأمین‌کننده = Σ (purchaseUnitCost × qty)  روی اقلام فاکتورهای CONFIRMED
 *   درآمد ناخالص همان اقلام = Σ (unitPrice × qty)
 *   سود ناخالص ما = درآمد ناخالص − بدهی به تأمین‌کننده − سهم تخفیف ما
 *
 * ⚠️ تخفیف ما (Invoice.discountAmount) در سطح فاکتور است، نه قلم. برای تفکیک به
 * تأمین‌کننده باید به نسبت مبلغ قلم (lineTotal) بین اقلام سرشکن شود، طوری که مجموع
 * سهم‌ها دقیقاً برابر مبلغ تخفیف بماند — همان الگوی compute-sponsor-split.ts
 * (تفریق برای آخرین سهم، نه ضرب مستقیم روی همه؛ وگرنه گرد‌کردن جمع را به‌هم می‌زند).
 */

export interface SettlementLineItem {
  supplierId: string
  qty: number
  lineTotal: number // تومان = unitPrice × qty
  purchaseUnitCost: number // تومان — اسنپ‌شات لحظهٔ فروش
}

export interface SupplierSettlementShare {
  supplierId: string
  itemCount: number
  qty: number
  debtToSupplier: number // بدهی ما به این تأمین‌کننده
  grossRevenue: number // درآمد ناخالص این اقلام
  discountShare: number // سهم این تأمین‌کننده از «تخفیف ما»‌ی فاکتور، سرشکن‌شده
  netMargin: number // grossRevenue − debtToSupplier − discountShare
}

/**
 * سرشکن‌کردن یک مبلغ سطح‌فاکتور بین چند قلم، به نسبت وزن هر قلم — با تضمین اینکه مجموع
 * خروجی دقیقاً برابر amount بماند. باقیماندهٔ گردکردن به آخرین قلم می‌رود، نه اینکه هرکدام
 * جدا گرد شوند (همان درسِ compute-sponsor-split.ts).
 */
export function prorateAcrossLines(weights: number[], amount: number): number[] {
  if (weights.length === 0) return []
  const total = weights.reduce((sum, w) => sum + w, 0)
  if (total <= 0 || amount === 0) return weights.map(() => 0)

  const shares = weights.map((w) => Math.round((w / total) * amount))
  const allocated = shares.reduce((sum, s) => sum + s, 0)
  shares[shares.length - 1] += amount - allocated
  return shares
}

/** تسویهٔ اقلام یک فاکتور CONFIRMED با تأمین‌کنندگانش — می‌تواند چند تأمین‌کننده در یک فاکتور باشد. */
export function computeSupplierSettlementForInvoice(
  items: SettlementLineItem[],
  invoiceDiscountAmount: number,
): SupplierSettlementShare[] {
  const discountShares = prorateAcrossLines(
    items.map((i) => i.lineTotal),
    invoiceDiscountAmount,
  )

  const bySupplier = new Map<string, SupplierSettlementShare>()
  items.forEach((item, index) => {
    let group = bySupplier.get(item.supplierId)
    if (!group) {
      group = {
        supplierId: item.supplierId,
        itemCount: 0,
        qty: 0,
        debtToSupplier: 0,
        grossRevenue: 0,
        discountShare: 0,
        netMargin: 0,
      }
      bySupplier.set(item.supplierId, group)
    }
    group.itemCount += 1
    group.qty += item.qty
    group.debtToSupplier += item.purchaseUnitCost * item.qty
    group.grossRevenue += item.lineTotal
    group.discountShare += discountShares[index]
  })

  for (const group of bySupplier.values()) {
    group.netMargin = group.grossRevenue - group.debtToSupplier - group.discountShare
  }

  return Array.from(bySupplier.values())
}

/** جمع چند نتیجهٔ computeSupplierSettlementForInvoice (چند فاکتور) به‌ازای هر تأمین‌کننده. */
export function mergeSupplierSettlements(perInvoice: SupplierSettlementShare[][]): SupplierSettlementShare[] {
  const bySupplier = new Map<string, SupplierSettlementShare>()
  for (const invoiceShares of perInvoice) {
    for (const share of invoiceShares) {
      let group = bySupplier.get(share.supplierId)
      if (!group) {
        group = { ...share }
        bySupplier.set(share.supplierId, group)
        continue
      }
      group.itemCount += share.itemCount
      group.qty += share.qty
      group.debtToSupplier += share.debtToSupplier
      group.grossRevenue += share.grossRevenue
      group.discountShare += share.discountShare
      group.netMargin += share.netMargin
    }
  }
  return Array.from(bySupplier.values())
}
