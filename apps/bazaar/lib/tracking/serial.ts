// فاز ۲۷ کارت ۰۹ (Q28=الف): کالای `SERIAL` یک پارتی با مقدار یک یا صفر است — مدل جدا
// ندارد (یک جدول `ProductBatch`). این فایل آن یک بُعد خاص سریال را از FEFO عمومی
// جدا می‌کند.

export interface SerialAllocation {
  batchId: string
  qty: number
}

export interface SerialRow {
  batchId: string
  qty: 1
}

/**
 * یک تخصیص FEFO (که می‌تواند یک `batchId` را با `qty` بیش از ۱ برگرداند) را به ردیف‌های
 * سریال می‌شکند — هر سریال خودش یک ردیف با مقدار ۱ است، نه یک ردیف با مقدار N.
 */
export function splitSerials(batches: SerialAllocation[]): SerialRow[] {
  const rows: SerialRow[] = []
  for (const batch of batches) {
    for (let i = 0; i < batch.qty; i++) rows.push({ batchId: batch.batchId, qty: 1 })
  }
  return rows
}

/** پارتی سریالی با مقدار صفر دیگر قابل فروش نیست */
export function isSellableSerial(batch: { qty: number }): boolean {
  return batch.qty > 0
}
