// فاز ۱۷ گام ۲ (سند بند ۳-۲ و ۴-۱): بازمحاسبهٔ `allocatedExpense` و `landedUnitCost`.
//
// چرا بازمحاسبه و نه «جمع‌کردن روی مقدار قبلی»: یک فاکتور خرید می‌تواند چند سند هزینه
// بخورد (حمل، بعداً گمرک، بعداً بسته‌بندی) و یکی از آن‌ها هم می‌تواند حذف شود. اگر
// افزایشی حساب شود، حذف یک هزینه باید معکوس دقیق همان محاسبه باشد و هر خطای گرد کردن
// برای همیشه در عدد می‌ماند. با خواندن دوبارهٔ Σ allocations، عدد همیشه با دفتر می‌خواند.
import type { Prisma } from '@prisma/bazaar-client'
import { landedUnitCost } from '@/lib/money/allocate'

type Tx = Prisma.TransactionClient

/** باید داخل همان `$transaction`ِ ثبت/حذف سند هزینه صدا زده شود. */
export async function recomputeLandedCost(tx: Tx, purchaseInvoiceItemIds: string[]) {
  if (purchaseInvoiceItemIds.length === 0) return

  const items = await tx.purchaseInvoiceItem.findMany({
    where: { id: { in: purchaseInvoiceItemIds } },
    select: { id: true, qty: true, netAmount: true },
  })

  const sums = await tx.expenseAllocation.groupBy({
    by: ['purchaseInvoiceItemId'],
    where: { purchaseInvoiceItemId: { in: purchaseInvoiceItemIds } },
    _sum: { amount: true },
  })
  const allocatedById = new Map(sums.map((s) => [s.purchaseInvoiceItemId, s._sum.amount ?? 0]))

  for (const item of items) {
    const allocated = allocatedById.get(item.id) ?? 0
    await tx.purchaseInvoiceItem.update({
      where: { id: item.id },
      data: {
        allocatedExpense: allocated,
        landedUnitCost: landedUnitCost(item.netAmount, allocated, item.qty),
      },
    })
  }
}
