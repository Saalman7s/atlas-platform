// فاز ۱۷ گام ۳ — شکل کامل فرمول برای پاسخ API.
//
// ⚠️ در فایل route نمی‌ماند: Next.js اجازهٔ export دلخواه از یک route handler را
// نمی‌دهد (فقط متدهای HTTP و چند config مشخص) و build را می‌شکند.
import type { Prisma } from '@prisma/bazaar-client'

export const RECIPE_INCLUDE = {
  outputProduct: { select: { id: true, name: true, sku: true, unit: true, unitCode: true } },
  inputs: {
    include: { product: { select: { id: true, name: true, sku: true, unit: true, unitCode: true } } },
    orderBy: { id: 'asc' },
  },
  _count: { select: { productionOrders: true } },
} satisfies Prisma.RecipeInclude
