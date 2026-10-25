// فاز ۱۷ گام ۵ — ارزش‌گذاری یک *مقدار* موجودی در یک لحظهٔ مشخص، از روی دفتر StockMove.
// «ابزار شمارش از قبل هست — دوباره نساز»: این فایل جریان شمارش جدیدی نیست، فقط
// ارزش‌گذاری همان مقداری است که از دفتر بازسازی می‌شود (همان الگوی rebuild-stock-qty.ts،
// منتها در یک نقطه از زمان، نه «الان»).
//
// 🔴 فاز ۱۹ پ۱۳ (BZR-M23، PACK.md ق۴/ق۵)، کارت ۰۴b — تصحیح کارت ۰۴: بها دیگر «آخرین
// حرکت ورودی باقیمت» نیست. ۰۴ بین سه گزینهٔ OQ-1، **ج) میانگین متحرک دائمی** را انتخاب
// کرد. کارت ۰۴ این را به‌غلط با Σ(qty×unitCost)÷Σqty روی همهٔ ورودی‌های باقیمت تا asOf
// (یعنی میانگین **تجمعی**، گزینهٔ الف) یکی گرفت، با این استدلال که «خروج میانگین را
// تغییر نمی‌دهد پس ترتیب مهم نیست». این استدلال غلط است: خروج مقداری را که میانگینِ
// قبلی با آن وزن‌دهی شده کوچک می‌کند، و وقتی آن مقدار به صفر یا کمتر برسد، خریدِ بعدی
// باید میانگین را **از نو** شروع کند، نه با موجودیِ از‌بین‌رفته ترکیب شود. مثال ردکننده:
// in 10@100 → out 9 → in 10@200: میانگین متحرک واقعی = (1×100 + 10×200) ÷ 11 = 191،
// نه (10×100+10×200)÷20 = 150 که کد تجمعی می‌داد. کد زیر پس به یک حلقهٔ ترتیبی روی
// createdAt برگشته، نه یک جمع؛ تابع یک «موجودی وزن‌دهی» (runningQty) و یک «میانگین
// جاری» (avg) را به‌ترتیب رویدادها جلو می‌برد:
//   ۱) خروج (qty<0): فقط runningQty کم می‌شود؛ avg دست‌نخورده.
//   ۲) ورودی باقیمت (qty>0 && unitCost!==null؛ صفر صریح/اشانتیون هم همین‌جاست، ق۱۰):
//      اگر avg هنوز معلوم نیست **یا** runningQty<=0 (موجودیِ وزن‌دهی‌شده تهی/منفی شده)
//      ⟸ ۰۴، ۱۴۰۵/۰۸/۰۳: «بهای همان خرید» — موجودی قبلی رفته، میانگین از همین خرید از
//      نو شروع می‌شود. وگرنه میانگین وزنی معمول: avg = (runningQty×avg + qty×unitCost) ÷
//      (runningQty+qty). بعد در هر دو حالت runningQty += qty.
//   ۳) ورودی بی‌بها (qty>0 && unitCost===null): ۰۴، ۱۴۰۵/۰۸/۰۳: «با میانگین فعلی» —
//      اگر میانگینی از قبل معلوم است، این مقدار با همان میانگین وارد موجودیِ وزن‌دهی
//      می‌شود (runningQty += qty، avg دست‌نخورده) و در خریدهای بعدی وزن می‌گیرد؛ اگر هنوز
//      هیچ میانگینی معلوم نیست، این مقدار بیرون از runningQty می‌ماند (کالا uncosted
//      باقی می‌ماند) تا اولین ورودی باقیمت برسد — همان حالت «ریست» بالا، چون آن ورودیِ
//      بی‌بها هیچ‌وقت در runningQty شرکت نکرده بود.
// دقت کامل در طول حلقه نگه داشته می‌شود؛ Math.round فقط روی avg نهایی زده می‌شود.
// دامنهٔ این تغییر OQ-6 الف است: فقط خودِ این تابع (و هر عددی که از آن می‌آید —
// closingInventoryValue، cogs، اسنپ‌شات ارزش‌گذاری) عوض می‌شود؛ resolveCostBasis و
// Product.currentUnitCost دست‌نخورده‌اند.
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
  /** میانگین متحرک دائمی حرکت‌های ورودی باقیمت (پ۱۳، OQ-1 ج)؛ null یعنی بهای شناخته‌شده‌ای نیست — با صفر یکی نیست */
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
 * میانگین متحرک دائمی **یک کالا** در لحظهٔ `asOf`، از روی `moves` همان کالا (فراخوان
 * تضمین می‌کند همهٔ ورودی‌ها یک `productId` دارند — این تابع خودش فیلتر نمی‌کند).
 * الگوریتم کامل و دلیل هر سه حالت در کامنت سر فایل؛ همان پیمایش ترتیبی‌ای که
 * `valueStockAt` به‌ازای هر کالا صدا می‌زند — **یک** پیاده‌سازی، نه دو.
 *
 * 🔴 برخلاف `valueStockAt`، این تابع روی qty نهاییِ صفر یا منفی `continue` نمی‌زند —
 * یک کالای فروخته‌شده تا صفر هنوز تاریخچهٔ بهایی دارد که کارت ۰۶ (شمارش انبار) باید
 * بتواند آن را بخواند، حتی وقتی `valueStockAt` برایش هیچ ردیفی برنمی‌گرداند.
 */
export function movingAverageCostAt(moves: ValuationMove[], asOf: Date): number | null {
  const asOfMs = asOf.getTime()
  const relevant = moves.filter((m) => m.createdAt.getTime() <= asOfMs)
  const sortedMoves = [...relevant].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  let runningQty = 0
  let avg: number | null = null
  for (const move of sortedMoves) {
    if (move.qty < 0) {
      runningQty += move.qty
      continue
    }
    if (move.unitCost !== null) {
      if (avg === null || runningQty <= 0) {
        avg = move.unitCost
      } else {
        avg = (runningQty * avg + move.qty * move.unitCost) / (runningQty + move.qty)
      }
      runningQty += move.qty
    } else if (avg !== null) {
      runningQty += move.qty
    }
    // avg === null && move.unitCost === null: ورودی بی‌بها پیش از هر میانگینی —
    // بیرون از runningQty می‌ماند تا اولین ورودی باقیمت از نو شروع کند (بالا)
  }
  // گرد به نزدیک‌ترین تومان، نه رو به پایین — همان قاعدهٔ landedUnitCost
  // (lib/money/allocate.ts:61) برای «یک عدد واحد، بدون باقیمانده‌ای برای ذخیره».
  return avg === null ? null : Math.round(avg)
}

/**
 * ارزش موجودی هر کالا را در لحظهٔ `asOf` از روی دفتر `moves` بازمی‌سازد.
 *
 * برای هر کالا:
 *   qty = Σ qty همهٔ حرکت‌هایی که createdAt <= asOf (ورود و خروج، فرقی نمی‌کند)
 *   unitCost = `movingAverageCostAt` همان زیرمجموعهٔ حرکت‌ها (پ۱۳، OQ-1 ج، ق۱۰)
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

    // productMoves از قبل تا asOf فیلتر شده؛ عبور دوباره‌اش از همان فیلتر داخل
    // movingAverageCostAt بی‌اثر است (idempotent) و اینجا فقط برای اینکه آن تابع
    // مستقل و خودکفا بماند (کارت ۰۴b، افزودهٔ مدیر).
    const unitCost = movingAverageCostAt(productMoves, asOf)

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
