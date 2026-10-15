// فاز ۱۷ گام ۵ (سند بند ۵-۴، «تنها نوشتن ماهانه») — یک اسنپ‌شات منجمد از ارزش موجودی،
// نه یک شمارش جدید («ابزار شمارش از قبل هست» — بند ۴-۳). خودِ محاسبه در valuation.ts
// (کارت ۰۴) است؛ این فایل فقط دفتر StockMove را می‌خواند، valueStockAt را صدا می‌زند،
// و نتیجه را در یک InventoryValuationSnapshot + ردیف‌های InventoryValuationLine آن
// می‌نویسد — همه در یک $transaction، چون سربرگ بدون ردیف یک عدد غیرقابل‌توضیح است.
//
// ق۷/BRIEF ت۶ («بازنویسی اسنپ‌شات یعنی تغییر عدد منجمد»): این ماژول خودش چک نمی‌کند
// که asOf داخل یک دورهٔ CLOSED است یا نه — آن چک روی AccountingPeriod است، مدلی که این
// فایل حتی نمی‌شناسد (جداسازی لایه‌ها، ق۶). رد ۴۰۹ آن، و رد ۴۰۹ تکراری P2002 روی
// @@unique([organizationId, asOf, basis])، مسئولیت روت API است، نه این تابع — آن دو
// چک باید *پیش از* باز شدن این $transaction انجام شوند تا یک تراکنش شکست‌خورده بی‌جهت
// باز نشود.
//
// 🔴 upsert یا delete-and-recreate هرگز این‌جا نیست — دوباره اجرای همان (asOf, basis)
// باید P2002 بدهد (کارت خودِ همین فایل). جایگزینیِ اسنپ‌شات یک دورهٔ باز فقط از راه
// `DELETE /api/inventory/valuation/[id]` ممکن است که عمداً در این کارت ساخته نمی‌شود؛
// حذف اسنپ‌شات PERIOD_END یک دورهٔ بازگشایی‌شده هم کار تراکنش بازگشایی کارت ۱۵ است،
// نه این مسیر.
import type { Prisma } from '@prisma/bazaar-client'
import { valueStockAt, type StockValuation } from './valuation'

type Tx = Prisma.TransactionClient

/**
 * دفتر StockMove سازمان را تا asOf می‌خواند و valueStockAt (کارت ۰۴) را روی آن اجرا
 * می‌کند. بدون نوشتن — هم POST (قبل از commit، برای ساختن ردیف‌ها) و هم GET (پیش‌نمایش)
 * از همین یک تابع استفاده می‌کنند تا عددی که کاربر در پیش‌نمایش می‌بیند با عددی که
 * commit می‌شود هرگز دو مسیر محاسباتی جدا نداشته باشد (همان اصل ق۶: یک تابع محاسبه می‌کند).
 *
 * client می‌تواند db معمولی (GET، بدون تراکنش) یا tx داخل $transaction (POST) باشد —
 * هر دو یک رابط `stockMove.findMany` دارند.
 */
export async function computeStockValuation(
  client: Tx,
  organizationId: string,
  asOf: Date,
): Promise<StockValuation> {
  const moves = await client.stockMove.findMany({
    where: { organizationId, createdAt: { lte: asOf } },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })

  return valueStockAt(moves, asOf)
}

export interface WriteValuationSnapshotInput {
  organizationId: string
  asOf: Date
  basis: 'OPENING_SEED' | 'MONTH_END' | 'PERIOD_END'
  createdById: string
}

export interface WriteValuationSnapshotResult {
  id: string
  asOf: Date
  basis: 'OPENING_SEED' | 'MONTH_END' | 'PERIOD_END'
  totalValue: number
  uncostedProductCount: number
  negativeQtyProductCount: number
}

/**
 * باید داخل یک $transaction صدا زده شود (پاس‌دادن tx الزامی است). سربرگ
 * InventoryValuationSnapshot و همهٔ ردیف‌های InventoryValuationLine آن را با یک
 * createMany در همان تراکنش می‌نویسد. اگر @@unique([organizationId, asOf, basis])
 * نقض شود، Prisma همین‌جا P2002 پرتاب می‌کند — این تابع آن را نمی‌گیرد، روت باید.
 */
export async function writeValuationSnapshot(
  tx: Tx,
  input: WriteValuationSnapshotInput,
): Promise<WriteValuationSnapshotResult> {
  const valuation = await computeStockValuation(tx, input.organizationId, input.asOf)

  const snapshot = await tx.inventoryValuationSnapshot.create({
    data: {
      organizationId: input.organizationId,
      asOf: input.asOf,
      basis: input.basis,
      totalValue: valuation.totalValue,
      uncostedProductCount: valuation.uncostedProductCount,
      negativeQtyProductCount: valuation.negativeQtyProductCount,
      createdById: input.createdById,
    },
  })

  if (valuation.lines.length > 0) {
    await tx.inventoryValuationLine.createMany({
      data: valuation.lines.map((line) => ({
        snapshotId: snapshot.id,
        productId: line.productId,
        qty: line.qty,
        unitCost: line.unitCost,
        value: line.value,
      })),
    })
  }

  return {
    id: snapshot.id,
    asOf: snapshot.asOf,
    basis: input.basis,
    totalValue: valuation.totalValue,
    uncostedProductCount: valuation.uncostedProductCount,
    negativeQtyProductCount: valuation.negativeQtyProductCount,
  }
}
