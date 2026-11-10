// فاز ۲۷ کارت ۰۹ (Q29=ج/Q34=الف): انتخاب خودکار پارتی در صندوق به روش FEFO
// (نزدیک‌ترین انقضا اول مصرف می‌شود)، قابل تغییر دستی با یک کلیک روی ردیف سبد (کارت ۲۰).
//
// 🔴 ترتیب، به همین دقت:
//   ۱. `isUnknown` اول (Q34 — پارتی «نامعلوم (اولیه)» همیشه اول مصرف می‌شود)
//   ۲. `expiresAt` صعودی، با `null` آخر (پارتی بی‌انقضا «اولین منقضی» نیست)
//   ۳. `createdAt` صعودی به‌عنوان مقسوم‌علیه قطعی وقتی دو پارتی انقضای یکسان دارند
//
// باید **کامل و قطعی** باشد: همان ورودی همیشه همان خروجی را بدهد، چون کارت ۲۰ همین
// نتیجه را روی ردیف سبد نشان می‌دهد — انتخاب غیرقطعی مثل یک باگ در صندوق دیده می‌شود.

export interface FefoBatch {
  batchId: string
  /** مقدار باقی‌ماندهٔ همین پارتی، به واحد پایهٔ کالا */
  qty: number
  expiresAt: Date | null
  isUnknown: boolean
  createdAt: Date
}

export interface FefoAllocation {
  batchId: string
  qty: number
}

export interface FefoAllocationResult {
  allocations: FefoAllocation[]
  /** مقدار درخواستی که از کل پارتی‌های موجود تأمین نشد؛ هرگز منفی */
  shortage: number
}

function compareFefo(a: FefoBatch, b: FefoBatch): number {
  if (a.isUnknown !== b.isUnknown) return a.isUnknown ? -1 : 1

  if (a.expiresAt === null || b.expiresAt === null) {
    if (a.expiresAt === b.expiresAt) return a.createdAt.getTime() - b.createdAt.getTime()
    return a.expiresAt === null ? 1 : -1
  }

  const expiryDiff = a.expiresAt.getTime() - b.expiresAt.getTime()
  if (expiryDiff !== 0) return expiryDiff
  return a.createdAt.getTime() - b.createdAt.getTime()
}

export interface AllocateFefoInput {
  requestedQty: number
  batches: FefoBatch[]
}

export function allocateFefo({ requestedQty, batches }: AllocateFefoInput): FefoAllocationResult {
  if (requestedQty <= 0) return { allocations: [], shortage: 0 }

  const ordered = [...batches].sort(compareFefo)
  const allocations: FefoAllocation[] = []
  let remaining = requestedQty

  for (const batch of ordered) {
    if (remaining <= 0) break
    if (batch.qty <= 0) continue
    const take = Math.min(batch.qty, remaining)
    allocations.push({ batchId: batch.batchId, qty: take })
    remaining -= take
  }

  return { allocations, shortage: Math.max(0, remaining) }
}
