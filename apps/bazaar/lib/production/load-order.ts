// فاز ۱۷ گام ۳ — شکل کامل سند تولید برای پاسخ API.
//
// یک جا تعریف شده تا چهار مسیر (ثبت، خواندن، ویرایش، تأیید) پاسخ هم‌شکل بدهند؛ وگرنه
// صفحهٔ سند بعد از «تأیید» فیلدی را گم می‌کرد که بعد از «ویرایش» داشت.
import type { Prisma } from '@prisma/bazaar-client'
import type { Tx } from '@/lib/db'

export const PRODUCTION_ORDER_INCLUDE = {
  outputProduct: { select: { id: true, name: true, sku: true, unit: true, unitCode: true } },
  recipe: { select: { id: true, name: true } },
  inputs: {
    include: { product: { select: { id: true, name: true, sku: true, unit: true, unitCode: true } } },
    orderBy: { id: 'asc' },
  },
  expenseLines: {
    include: { expenseCategory: { select: { id: true, name: true, kind: true } } },
    orderBy: { id: 'asc' },
  },
  createdBy: { select: { name: true } },
} satisfies Prisma.ProductionOrderInclude

export function loadProductionOrder(tx: Tx, id: string) {
  return tx.productionOrder.findUniqueOrThrow({
    where: { id },
    include: PRODUCTION_ORDER_INCLUDE,
  })
}

export type LoadedProductionOrder = Prisma.ProductionOrderGetPayload<{
  include: typeof PRODUCTION_ORDER_INCLUDE
}>
