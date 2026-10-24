// فاز ۱۷ گام ۵ — ارزش‌گذاری یک *مقدار* موجودی در یک لحظهٔ مشخص، از روی دفتر StockMove.
// «ابزار شمارش از قبل هست — دوباره نساز»: این فایل جریان شمارش جدیدی نیست، فقط
// ارزش‌گذاری همان مقداری است که از دفتر بازسازی می‌شود (همان الگوی rebuild-stock-qty.ts،
// منتها در یک نقطه از زمان، نه «الان»).
//
// 🔴 فاز ۱۹ پ۱۳ (BZR-M23، PACK.md ق۴/ق۵): بها دیگر «آخرین حرکت ورودی باقیمت» نیست — آن
// روش کل یک کالا را با یک خط خرید عوض می‌کرد و با سه سند («میانگین موزون دوره‌ای»، همین
// فایل، و کامنت Product.currentUnitCost) ناهم‌خوان بود. ۰۴ (PACK.md، ۱۴۰۵/۰۸/۰۱) بین سه
// گزینهٔ OQ-1، **ج) میانگین متحرک دائمی** را انتخاب کرد: میانگین فقط با هر حرکت ورودیِ
// باقیمت به‌ترتیب به‌روز می‌شود؛ خروج هرگز آن را تغییر نمی‌دهد. چون خروج در میانگین اصلاً
// شرکت نمی‌کند، این «به‌روزرسانی مرحله‌به‌مرحله» با Σ(qty×unitCost)÷Σqty روی همان مجموعهٔ
// حرکت‌های ورودی باقیمت تا asOf یکی است — جمع و تقسیم ترتیب‌ناپذیر نیستند، پس کد زیر آن
// را به‌صورت یک جمع محاسبه می‌کند، نه یک حلقهٔ ترتیبی. دامنهٔ این تغییر OQ-6 الف است: فقط
// خودِ این تابع (و هر عددی که از آن می‌آید — closingInventoryValue، cogs، اسنپ‌شات
// ارزش‌گذاری) عوض می‌شود؛ resolveCostBasis و Product.currentUnitCost دست‌نخورده‌اند.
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
  /** میانگین موزون متحرک حرکت‌های ورودی باقیمت (پ۱۳)؛ null یعنی بهای شناخته‌شده‌ای نیست — با صفر یکی نیست */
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
 *   qty = Σ qty همهٔ حرکت‌هایی که createdAt <= asOf (ورود و خروج، فرقی نمی‌کند)
 *   unitCost = میانگین موزون متحرک حرکت‌های ورودی باقیمت (qty > 0 && unitCost !== null)
 *     با createdAt <= asOf = round(Σ(qty×unitCost) ÷ Σqty) روی همان زیرمجموعه؛ خروج و
 *     ورودی بی‌بها نه در صورت نه در مخرج شرکت می‌کنند (پ۱۳، OQ-1 ج، ق۱۰)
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

    // میانگین موزون متحرک — فقط حرکت‌های ورودی باقیمت (qty > 0 && unitCost !== null) در
    // صورت و مخرج شرکت می‌کنند؛ خروج هرگز میانگین را تغییر نمی‌دهد، و ورودیِ بی‌بها (مثل
    // ADJUSTMENT شمارش امروز) *کنار گذاشته* می‌شود، نه با بهای صفر وارد میانگین — آن
    // تفاوت همان چیزی است که uncostedProductCount را معنادار نگه می‌دارد (ق۱۰). ورودیِ
    // بهای صریح ۰ (اشانتیون) برعکس، در صورت و مخرج شرکت می‌کند و میانگین را به نسبت
    // مقدارش پایین می‌کشد — productMoves از قبل تا asOf فیلتر شده، پس حرکتی بعد از asOf
    // هرگز به این حلقه نمی‌رسد. جمع/تقسیم است، نه یک حلقهٔ «آخرین را نگه‌دار» — پس ترتیب
    // ورودی‌های productMoves روی نتیجه اثر ندارد (رجوع به کامنت سرِ فایل).
    let costedQty = 0
    let costedValue = 0
    for (const move of productMoves) {
      if (move.qty > 0 && move.unitCost !== null) {
        costedQty += move.qty
        costedValue += move.qty * move.unitCost
      }
    }
    // گرد به نزدیک‌ترین تومان، نه رو به پایین — همان قاعدهٔ landedUnitCost
    // (lib/money/allocate.ts:61) برای «یک عدد واحد، بدون باقیمانده‌ای برای ذخیره».
    const unitCost: number | null = costedQty > 0 ? Math.round(costedValue / costedQty) : null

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
