/**
 * تسویه با تأمین‌کننده — فاز ۴ بند ۴ (docs/bazaar/features/suppliers-and-settlement.md)،
 * اصلاح‌شده طبق پیوست ۱ بند ۱-۲ سند sales-pricing-and-sponsor.md (بازنویسی ۱۴۰۵/۰۶/۰۷).
 *
 *   بدهی به تأمین‌کننده = Σ (purchaseUnitCost × qty)  روی اقلام فاکتورهای CONFIRMED
 *   درآمد ناخالص همان اقلام = Σ (unitPrice × qty)
 *   سود ناخالص ما = درآمد ناخالص − بدهی به تأمین‌کننده − سهم تخفیف ما
 *
 * ⚠️ قبلاً تخفیف در سطح فاکتور بود و باید به نسبت مبلغ قلم بین اقلام سرشکن می‌شد
 * (prorateAcrossLines). حالا هر InvoiceItem اسنپ‌شات تخفیف واقعی خودش را دارد
 * (discountAmount، از درصد دستهٔ همان قلم) — دیگر سرشکن‌سازی لازم نیست، فقط جمع مستقیم.
 *
 * کارت ۲۴b (۰۴ ۱۴۰۵/۰۸/۱۰): «قلم بی‌تأمین‌کننده = کالای خود فروشگاه». یک قلم با
 * `supplierId: null` در تسویهٔ هیچ تأمین‌کننده‌ای شمرده نمی‌شود — این تابع عمداً آن را
 * نادیده می‌گیرد، نه فقط صدازننده‌ها. جمع‌های کل فاکتور (subtotal/total) از جای دیگری
 * می‌آیند و با این صرف‌نظر تغییر نمی‌کنند.
 */

export interface SettlementLineItem {
  supplierId: string | null
  qty: number
  lineTotal: number // تومان = unitPrice × qty
  purchaseUnitCost: number // تومان — اسنپ‌شات لحظهٔ فروش
  discountAmount: number // تومان — اسنپ‌شات تخفیف واقعی همین قلم
}

export interface SupplierSettlementShare {
  supplierId: string
  itemCount: number
  qty: number
  debtToSupplier: number // بدهی ما به این تأمین‌کننده
  grossRevenue: number // درآمد ناخالص این اقلام
  discountShare: number // مجموع تخفیف واقعی اقلام این تأمین‌کننده
  netMargin: number // grossRevenue − debtToSupplier − discountShare
}

/** تسویهٔ اقلام یک فاکتور CONFIRMED با تأمین‌کنندگانش — می‌تواند چند تأمین‌کننده در یک فاکتور باشد. */
export function computeSupplierSettlementForInvoice(items: SettlementLineItem[]): SupplierSettlementShare[] {
  const bySupplier = new Map<string, SupplierSettlementShare>()
  for (const item of items) {
    // کارت ۲۴b: کالای بی‌تأمین‌کننده (قلم با supplierId: null) کالای خود فروشگاه است —
    // در تسویهٔ هیچ تأمین‌کننده‌ای نمی‌آید.
    if (item.supplierId === null) continue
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
    group.discountShare += item.discountAmount
  }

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
