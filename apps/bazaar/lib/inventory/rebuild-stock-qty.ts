/**
 * بازسازی Product.stockQty از منبع حقیقت (فاز ۱۰، docs/bazaar/features/inventory.md بند ۲):
 * مجموع StockMove.qty همان کالا. stockQty یک کش بازساختنی است — اگر مسیر عادی
 * (applyStockMove) به هر دلیل صدا زده نشد یا داده‌ای دستی در دیتابیس دستکاری شد، این
 * اسکریپت وضعیت را از نو حساب می‌کند.
 *
 * اجرا: `pnpm --filter @atlas/bazaar rebuild:stock-qty`
 */
import { db } from '../db'

async function main() {
  const products = await db.product.findMany({ select: { id: true, name: true, stockQty: true } })

  let changed = 0
  for (const product of products) {
    const agg = await db.stockMove.aggregate({
      where: { productId: product.id },
      _sum: { qty: true },
    })
    const correct = agg._sum.qty ?? 0
    if (correct !== (product.stockQty ?? 0)) {
      await db.product.update({ where: { id: product.id }, data: { stockQty: correct } })
      changed += 1
      console.log(`اصلاح شد: «${product.name}» (${product.id}) از ${product.stockQty ?? 0} به ${correct}`)
    }
  }

  console.log(`پایان — ${products.length} کالا بررسی شد، ${changed} مورد اصلاح شد.`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
