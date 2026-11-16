/**
 * بازسازی Product.stockQty از منبع حقیقت (فاز ۱۰، docs/bazaar/features/inventory.md بند ۲):
 * مجموع StockMove.qty همان کالا. stockQty یک کش بازساختنی است — اگر مسیر عادی
 * (applyStockMove) به هر دلیل صدا زده نشد یا داده‌ای دستی در دیتابیس دستکاری شد، این
 * اسکریپت وضعیت را از نو حساب می‌کند.
 *
 * فاز ۲۷ کارت ۱۸ (Q12=ب/Q33=الف): یک گذر دوم و **مستقل**، برای `ProductBatch.qty` —
 * مجموع `StockMove.qty WHERE batchId = …` در برابر مقدار ذخیره‌شدهٔ همان پارتی.
 * 🔴 این دو گذر عمداً مستقل‌اند: گذر اول (کالا) همچنان روی **همهٔ** حرکت‌ها جمع می‌زند
 * (پارتی‌دار یا نه) — یعنی کالایی که ردیابی‌اش وسط عمر روشن شده (بخشی از تاریخچه‌اش
 * بدون batchId، بخشی با) همچنان درست جمع می‌شود. گذر دوم فقط حرکت‌های همان پارتی را
 * می‌بیند. گذر اول **بایت‌به‌بایت** دست‌نخورده ماند.
 *
 * اجرا: `pnpm --filter @atlas/bazaar rebuild:stock-qty` (هر دو گذر)
 *        `pnpm --filter @atlas/bazaar rebuild:stock-qty -- --products-only` (فقط کالا)
 *        `pnpm --filter @atlas/bazaar rebuild:stock-qty -- --batches-only` (فقط پارتی)
 */
import { db } from '../db'

async function rebuildProductStockQty() {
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

/** گذر دوم و مستقل کارت ۱۸ — بازسازی `ProductBatch.qty` از مجموع `StockMove.qty` همان پارتی. */
async function rebuildBatchQty() {
  const batches = await db.productBatch.findMany({ select: { id: true, batchNo: true, qty: true } })

  let changed = 0
  for (const batch of batches) {
    const agg = await db.stockMove.aggregate({
      where: { batchId: batch.id },
      _sum: { qty: true },
    })
    const correct = agg._sum.qty ?? 0
    if (correct !== batch.qty) {
      await db.productBatch.update({ where: { id: batch.id }, data: { qty: correct } })
      changed += 1
      console.log(`اصلاح شد: پارتی «${batch.batchNo}» (${batch.id}) از ${batch.qty} به ${correct}`)
    }
  }

  console.log(`پایان — ${batches.length} پارتی بررسی شد، ${changed} مورد اصلاح شد.`)
}

async function main() {
  const args = process.argv.slice(2)
  const productsOnly = args.includes('--products-only')
  const batchesOnly = args.includes('--batches-only')

  if (!batchesOnly) await rebuildProductStockQty()
  if (!productsOnly) await rebuildBatchQty()
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
