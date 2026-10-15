// فاز ۱۷ گام ۵ (سند بند ۴-۳، «میانگین موزون دوره‌ای») — ارزش‌گذاری یک *مقدار* موجودی
// در یک لحظهٔ مشخص، از روی دفتر StockMove. «ابزار شمارش از قبل هست — دوباره نساز»: این
// فایل جریان شمارش جدیدی نیست، فقط ارزش‌گذاری همان مقداری است که از دفتر بازسازی می‌شود
// (همان الگوی rebuild-stock-qty.ts، منتها در یک نقطه از زمان، نه «الان»).
//
// خالص است: هیچ db، هیچ import از Prisma client. فراخوان ردیف‌های StockMove را خودش از
// دیتابیس می‌گیرد (lib/periods/collect-period-inputs.ts، کارت ۰۶) و اینجا فقط محاسبه
// می‌شود — دقیقاً همان مرز unpack-cost.ts.
//
// 🔴 Product.currentUnitCost منبع بها در این فایل **ممنوع** است. کامنت خودِ آن فیلد
// (packages/core/database/prisma/bazaar/schema.prisma:425) می‌گوید عمداً تقریبی است و
// با هر خرید یا تأیید تولیدِ بعدی رونویسی می‌شود — یعنی یک کش لحظه‌ای، نه تاریخچه. اگر
// این‌جا از آن استفاده می‌شد، موجودی فصل قبل با قیمت فصل جاری ارزش‌گذاری می‌شد، و چون
// BRIEF ت۶ اسنپ‌شات بسته‌شده را دیگر هرگز دوباره حساب نمی‌کند، آن عدد غلط برای همیشه
// منجمد می‌شد. بها فقط از خودِ دفتر StockMove بازسازی می‌شود؛ اگر دفتر چیزی ندارد، بها
// «ناشناخته» گزارش می‌شود، نه حدس زده.
//
// 🔴 فیلتر زمانی روی `createdAt` است، نه هیچ تاریخ سندی (ق۳). StockMove ستون تاریخ رویداد
// ندارد — حرکت داخل همان $transaction تأیید سند ساخته می‌شود، پس createdAt خودِ لحظهٔ
// رویداد است. گزارش سود دوره هم خرید و تولید را روی confirmedAt فیلتر می‌کند تا این دو
// با هم جمع‌پذیر بمانند؛ پیوستن به تاریخ فاکتور/سند اینجا همان ناهم‌زمانی ساعت را
// برمی‌گرداند که ق۳ صریحاً رد کرده.

/** یک ردیف خام از StockMove — فراخوان آن را از دیتابیس می‌گیرد، این فایل چیزی نمی‌خواند. */
export interface ValuationMove {
  productId: string
  /** مثبت = ورود، منفی = خروج — همان قرارداد StockMove.qty */
  qty: number
  /** تومان، فقط برای ورودی‌ها معنا دارد؛ null یعنی این حرکت بها حمل نمی‌کند (مثل RETURN بدون بها یا SALE) */
  unitCost: number | null
  createdAt: Date
}

export interface ValuationLine {
  productId: string
  /** Σ qty حرکت‌های این کالا تا asOf — می‌تواند منفی باشد (فاز ۰ هرگز فروش را به موجودی مشروط نکرده) */
  qty: number
  /** بهای بازسازی‌شده از آخرین حرکت ورودی باقیمت؛ null یعنی بهای شناخته‌شده‌ای نیست — با صفر یکی نیست */
  unitCost: number | null
  /** qty × unitCost وقتی unitCost شناخته‌شده و qty مثبت باشد، وگرنه همیشه ۰ */
  value: number
}

export interface StockValuation {
  /** کالاهایی با qty === 0 حذف می‌شوند؛ هیچ‌جا شمارش نمی‌شوند */
  lines: ValuationLine[]
  /** Σ lines.value — دقیقاً، چون qty × unitCost ضرب دو Int است و باقیمانده‌ای ندارد */
  totalValue: number
  /** qty > 0 ولی هیچ حرکت ورودی باقیمتی تا asOf پیدا نشد (مثلاً موجودی فقط-ADJUSTMENT) */
  uncostedProductCount: number
  /** qty < 0 — مجاز، نه خطا؛ فقط برچسب می‌خورد تا در totalValue به‌غلط صفر یا منفی نشود */
  negativeQtyProductCount: number
}

/**
 * ارزش موجودی هر کالا را در لحظهٔ `asOf` از روی دفتر `moves` بازمی‌سازد.
 *
 * برای هر کالا:
 *   qty = Σ qty حرکت‌هایی که createdAt <= asOf
 *   unitCost = unitCost آخرین حرکت ورودی (qty > 0 و unitCost !== null) با createdAt <= asOf
 *   value = qty × unitCost وقتی هر دو شناخته‌اند و qty مثبت است، وگرنه ۰
 *
 * سه خروجی، هر سه همیشه برگردانده می‌شوند، هیچ‌کدام خاموش صفر نمی‌شوند (ق۲ بند ۳):
 * costed (در lines با unitCost غیر null)، uncosted (qty > 0 بدون بهای شناخته‌شده)،
 * negative (qty < 0).
 */
export function valueStockAt(moves: ValuationMove[], asOf: Date): StockValuation {
  const asOfMs = asOf.getTime()

  // گروه‌بندی به‌ازای کالا، فقط حرکت‌های تا asOf — همان فیلتر برای مقدار و برای بها،
  // چون هر دو باید یک «الان» واحد را ببینند (ق۳: یک ساعت).
  const byProduct = new Map<string, ValuationMove[]>()
  for (const move of moves) {
    if (move.createdAt.getTime() > asOfMs) continue
    const existing = byProduct.get(move.productId)
    if (existing) {
      existing.push(move)
    } else {
      byProduct.set(move.productId, [move])
    }
  }

  const lines: ValuationLine[] = []
  let totalValue = 0
  let uncostedProductCount = 0
  let negativeQtyProductCount = 0

  for (const [productId, productMoves] of byProduct) {
    const qty = productMoves.reduce((sum, m) => sum + m.qty, 0)
    if (qty === 0) continue

    // آخرین حرکت ورودی باقیمت — «آخرین» یعنی بزرگ‌ترین createdAt بین آن‌هایی که از قبل
    // تا asOf فیلتر شده‌اند، پس حرکتی که بعد از asOf بوده هرگز به اینجا نمی‌رسد (مورد
    // «قبل‌آخرین چون آخرین بعد از asOf است» دقیقاً همین‌جا حل می‌شود).
    let unitCost: number | null = null
    let latestAt = -Infinity
    for (const move of productMoves) {
      if (move.qty > 0 && move.unitCost !== null && move.createdAt.getTime() >= latestAt) {
        latestAt = move.createdAt.getTime()
        unitCost = move.unitCost
      }
    }

    if (qty < 0) {
      negativeQtyProductCount += 1
      lines.push({ productId, qty, unitCost, value: 0 })
      continue
    }

    if (unitCost === null) {
      uncostedProductCount += 1
      lines.push({ productId, qty, unitCost: null, value: 0 })
      continue
    }

    const value = qty * unitCost
    totalValue += value
    lines.push({ productId, qty, unitCost, value })
  }

  return { lines, totalValue, uncostedProductCount, negativeQtyProductCount }
}
