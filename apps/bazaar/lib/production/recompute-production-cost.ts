// فاز ۱۷ گام ۳ (سند بند ۴-۲): بازمحاسبهٔ `totalCost` و `outputUnitCost` یک سند تولید.
//
// چرا بازمحاسبه و نه «جمع‌کردن روی مقدار قبلی» — دقیقاً همان استدلال
// `recompute-landed-cost.ts`: یک سند تولید می‌تواند چند بار ویرایش شود (ورودی اضافه/کم
// شود، ردیف هزینه عوض شود، مقدار خروجی اصلاح شود). اگر افزایشی حساب می‌شد، حذف یک ردیف
// هزینه باید معکوس دقیق همان محاسبه می‌بود و هر خطای گرد کردن برای همیشه در عدد می‌ماند.
// با خواندن دوبارهٔ Σ از دفتر، عدد همیشه با دفتر می‌خواند.
import type { Prisma } from '@prisma/bazaar-client'
import { computeProductionCost } from '@/lib/production/compute-production-cost'

type Tx = Prisma.TransactionClient

/**
 * باید داخل همان `$transaction`ِ ثبت/ویرایش/تأیید سند تولید صدا زده شود.
 *
 * ⚠️ `expenseTotal` از `ExpenseAllocation` خوانده می‌شود نه از `ExpenseDoc.amount`:
 * سرشکن همان چیزی است که واقعاً وارد بها شده. این دو باید همیشه برابر باشند (ردیف روی
 * سند ۱۰۰٪ به همان سند می‌خورد)، ولی خواندن از سرشکن یعنی اگر روزی یک سند هزینهٔ
 * **مستقل** هم به این تولید تخصیص بخورد، خودبه‌خود دیده می‌شود.
 */
export async function recomputeProductionCost(tx: Tx, productionOrderId: string) {
  const order = await tx.productionOrder.findUnique({
    where: { id: productionOrderId },
    select: { id: true, outputQty: true },
  })
  if (!order) return null

  const [inputs, expenseAgg] = await Promise.all([
    tx.productionInput.findMany({
      where: { productionOrderId },
      select: { qty: true, unitCost: true },
    }),
    tx.expenseAllocation.aggregate({
      where: { productionOrderId },
      _sum: { amount: true },
    }),
  ])

  const result = computeProductionCost(inputs, expenseAgg._sum.amount ?? 0, order.outputQty)

  await tx.productionOrder.update({
    where: { id: productionOrderId },
    data: { totalCost: result.totalCost, outputUnitCost: result.outputUnitCost },
  })

  return result
}
