// فاز ۹ (docs/bazaar/features/dashboard-and-reports.md بند ۳): فرمول دقیق سود ناخالص.
// هر دو InvoiceItem و SalesReturnItem همین چهار فیلد را اسنپ‌شات‌شده دارند، پس یک فرمول
// برای هر دو کافی است — نیازی به join به InvoiceItem برای مرجوعی‌ها نیست.
export interface ReportLineItem {
  qty: number
  lineTotal: number // تومان = unitPrice × qty
  discountAmount: number // تومان — اسنپ‌شات تخفیف واقعی همین قلم
  purchaseUnitCost: number // تومان — اسنپ‌شات قیمت خرید لحظهٔ فروش
}

export function computeItemProfit(item: ReportLineItem): number {
  return item.lineTotal - item.discountAmount - item.purchaseUnitCost * item.qty
}

export function sumItemsProfit(items: ReportLineItem[]): number {
  return items.reduce((sum, item) => sum + computeItemProfit(item), 0)
}

/**
 * سود ناخالص بازه = Σ سود اقلام فاکتورهای CONFIRMED در بازه − Σ سود اقلام برگشتی
 * SalesReturnItem تأییدشده در بازه (مرجوعی‌ها با تاریخ تأیید خودشان فیلتر شده‌اند، نه
 * تاریخ فاکتور اصلی — این تفکیک بیرون از این تابع، در کوئری‌های route انجام می‌شود).
 */
export function computeGrossProfit(invoiceItems: ReportLineItem[], returnItems: ReportLineItem[]): number {
  return sumItemsProfit(invoiceItems) - sumItemsProfit(returnItems)
}
