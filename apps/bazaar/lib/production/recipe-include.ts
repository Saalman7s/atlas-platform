// فاز ۱۷ گام ۳ — شکل کامل فرمول برای پاسخ API.
//
// ⚠️ در فایل route نمی‌ماند: Next.js اجازهٔ export دلخواه از یک route handler را
// نمی‌دهد (فقط متدهای HTTP و چند config مشخص) و build را می‌شکند.
import type { Prisma } from '@prisma/bazaar-client'

export const RECIPE_INCLUDE = {
  outputProduct: { select: { id: true, name: true, sku: true, unit: true, unitCode: true } },
  inputs: {
    // ⚠️ بهای تمام‌شده و موجودی هم انتخاب می‌شوند تا فرم تولید بتواند پیش‌نمایش واقعی
    // نشان دهد، نه صفر — این مسیر پشت `requireAdmin` است (همان تلهٔ ۶-۸ سند که
    // `/api/products/cost-search` هم رعایت می‌کند).
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          unit: true,
          unitCode: true,
          currentUnitCost: true,
          purchasePrice: true,
          trackInventory: true,
          stockQty: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  },
  _count: { select: { productionOrders: true } },
} satisfies Prisma.RecipeInclude
