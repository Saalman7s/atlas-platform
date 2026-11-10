// فاز ۲۷ کارت ۰۹ (Q34=الف): شکل پارتی افتتاحیهٔ «نامعلوم (اولیه)» وقتی ردیابی روی کالایی
// روشن می‌شود — کل موجودی فعلی به این پارتی می‌رود، بی‌انقضا، و در FEFO همیشه اول
// مصرف می‌شود (`fefo.ts`: `isUnknown` اول). این فایل فقط شکل را برمی‌گرداند؛ نوشتنش
// داخل تراکنش تغییر انبار کار کارت ۱۸ است، نه این‌جا.

export interface OpeningBatchInput {
  /** موجودی فعلی کالا، همان لحظه‌ای که ردیابی روشن می‌شود */
  stockQty: number
}

export interface OpeningBatchShape {
  batchNo: 'نامعلوم (اولیه)'
  isUnknown: true
  expiresAt: null
  qty: number
}

export function openingBatch({ stockQty }: OpeningBatchInput): OpeningBatchShape {
  return {
    batchNo: 'نامعلوم (اولیه)',
    isUnknown: true,
    expiresAt: null,
    qty: stockQty,
  }
}
