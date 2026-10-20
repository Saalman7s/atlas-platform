// فاز ۱۷ گام ۵ (سند بند ۴-۳ تا ۴-۵): فرمول خالص سود دورهٔ مالی — خالص و بدون DB.
//
// 🔴 این ماژول هیچ `db`، هیچ import از Prisma و هیچ دانشی از وضعیت سند (CONFIRMED/DRAFT)
// ندارد. جمع‌آوری اعداد از دیتابیس کار `collect-period-inputs.ts` (کارت ۰۶) است؛ این‌جا
// فقط فرمول روی اعداد آمادهٔ ورودی اجرا می‌شود — دقیقاً همان مرز ق۶ پک.
//
// ق۱ — عبارت تولید این‌جا `productionConversionValue` نام دارد، **نه** `productionValue`
// و **نه** `productionCost`. این نام خودش نگهبان است: اگر کسی `ProductionOrder.totalCost`
// را زیر نام `productionValue` پاس بدهد، ورودی‌ها دوباره‌شمار می‌شوند — چون `totalCost`
// از قبل شامل بهای همان کالاهایی است که در `purchasesValue` وقتی خریداری شدند حساب شده‌اند.
// تولید فقط ارزش را «جابه‌جا» می‌کند؛ تنها ارزش **تازه‌ای** که وارد می‌کند هزینهٔ تبدیل است
// (دستمزد تولید، بسته‌بندی، ظرف، لیبل …) که برابر است با
// `ProductionOrder.totalCost − Σ ProductionInput.amount`.
//
// برهان بسته‌بودن حساب (مثال کرهٔ ق۱):
//   خرید ۱۰۰ کیلو کره، تمام‌شده ۱٬۰۰۰٬۰۰۰  ⟹  purchasesValue = 1,000,000
//   تولید: مصرف همان ۱٬۰۰۰٬۰۰۰ + دستمزد ۲۰۰٬۰۰۰ = totalCost 1,200,000 → خروجی ۷۰ کیلو
//   چیزی فروخته نشده ⟹ closingInventoryValue = 1,200,000
//   cogs باید صفر باشد: 0 + 1,000,000 + X − 1,200,000 = 0  ⟹  X = 200,000 (هزینهٔ تبدیل)
//   اگر به‌جای X عدد totalCost (یعنی 1,200,000) پاس داده شود، cogs می‌شود −1,000,000.

export interface PeriodPLInput {
  /** بهای موجودی در لحظهٔ شروع دوره — از دورهٔ بسته‌شدهٔ قبلی یا اسنپ‌شات اولیه (ق۲). */
  openingInventoryValue: number
  /** تمام‌شدهٔ خریدهای تأییدشدهٔ دوره: `Σ (netAmount + allocatedExpense)` (ق۳/ق۴) — هرگز `qty × landedUnitCost` گرد‌شده. */
  purchasesValue: number
  /** 🔴 فقط هزینهٔ تبدیل تولید — `ProductionOrder.totalCost − Σ ProductionInput.amount` (ق۱). هرگز `totalCost` کامل. */
  productionConversionValue: number
  /** بهای موجودی در لحظهٔ پایان دوره — از اسنپ‌شات ارزش‌گذاری (کارت ۰۴/۰۵). */
  closingInventoryValue: number
  /** فروش تأییدشده منهای مرجوعی تأییدشده، هر کدام با `confirmedAt` خودش (ق۳). */
  revenue: number
  /** هزینه‌های `PERIOD_COST` دوره — فقط این دسته، نه `PRODUCT_COST` (که در تولید/خرید حساب شده). */
  periodExpenses: number
  /**
   * فاز ۲۱، ق۱۰ — Σ `AssetDisposal.result` دوره که مثبت است (سود واگذاری)، فیلتر روی
   * `disposedAt` نه `createdAt` (همان ساعت ق۳). **مقدار غیرمنفی** — علامت از خودِ اتحاد
   * `netProfit` می‌آید، نه از این فیلد.
   */
  nonOperatingIncome: number
  /**
   * فاز ۲۱، ق۱۰ — Σ (−`AssetDisposal.result`) دوره که `result` منفی است (زیان واگذاری)،
   * یعنی قدرِ مطلق زیان. **مقدار غیرمنفی**. هیچ `ExpenseDoc`ای این عدد را نمی‌سازد.
   */
  nonOperatingExpense: number
}

export interface PeriodPL extends PeriodPLInput {
  /** `openingInventoryValue + purchasesValue + productionConversionValue − closingInventoryValue`. */
  cogs: number
  /** `revenue − cogs`. */
  grossProfit: number
  /**
   * `grossProfit − periodExpenses`. دقیقاً همان عددی که تا پیش از ۱۴۰۵/۰۷/۲۸ `netProfit`
   * نام داشت — فقط نامش درست شد.
   *
   * ⚠️ می‌تواند منفی باشد و این خطا نیست (`BRIEF ت۲`). هیچ ترم استهلاک — نه برآوردی، نه
   * دستی — هرگز به این فرمول اضافه نمی‌شود؛ کپشن «استهلاک لحاظ نشده» کار لایهٔ نمایش است
   * (ق۱۰)، نه این فایل.
   */
  operatingProfit: number
  /** `nonOperatingIncome − nonOperatingExpense`. می‌تواند منفی باشد — یک زیان واگذاری
   *  می‌تواند `operatingProfit` مثبت را منفی کند، و این دقیقاً رفتار خواسته‌شده است. */
  nonOperatingResult: number
  /**
   * `operatingProfit + nonOperatingResult` (۱۴۰۵/۰۷/۲۸ — پاسخ ۰۴ به س۲، ق۱۰).
   *
   * ⚠️ می‌تواند منفی باشد و این خطا نیست (`BRIEF ت۲`) — منفی‌اش «زیان خالص دوره» است.
   * هیچ ترم استهلاک — نه برآوردی، نه دستی — هرگز به این فرمول اضافه نمی‌شود؛ کپشن
   * «استهلاک لحاظ نشده» کار لایهٔ نمایش است (ق۱۰)، نه این فایل.
   */
  netProfit: number
}

/**
 * فرمول خالص سود دورهٔ مالی — خالص، بدون وابستگی به دیتابیس یا وضعیت سند.
 *
 * یک فیگور فصلی همین فرمول روی کل فصل است، نه جمعِ سه نتیجهٔ ماهانه (`BRIEF ت۵`) — این
 * خودش‌به‌خود همین‌جا رعایت می‌شود چون تابع فقط یک دسته عدد جمع‌شده می‌گیرد، نه فهرست ماه.
 */
export function computePeriodPL(input: PeriodPLInput): PeriodPL {
  const cogs = input.openingInventoryValue + input.purchasesValue + input.productionConversionValue - input.closingInventoryValue
  const grossProfit = input.revenue - cogs
  const operatingProfit = grossProfit - input.periodExpenses
  // 🔴 `+ 0` نرمال‌سازی می‌کند: اگر ورودی `-0` باشد (مثلاً جمعی خالی که منفی شده —
  // دقیقاً تلهٔ collect-period-inputs.ts دربارهٔ nonOperatingExpense)، `-0 + 0 === 0`
  // (صفرِ مثبت، نه `-0`) طبق IEEE754. بدون این، `-0` از `...input` پایین عبور می‌کرد و
  // روی JSON/toLocaleString می‌توانست «-۰» چاپ شود.
  const nonOperatingIncome = input.nonOperatingIncome + 0
  const nonOperatingExpense = input.nonOperatingExpense + 0
  const nonOperatingResult = nonOperatingIncome - nonOperatingExpense
  const netProfit = operatingProfit + nonOperatingResult

  return {
    ...input,
    cogs,
    grossProfit,
    operatingProfit,
    nonOperatingIncome,
    nonOperatingExpense,
    nonOperatingResult,
    netProfit,
  }
}
