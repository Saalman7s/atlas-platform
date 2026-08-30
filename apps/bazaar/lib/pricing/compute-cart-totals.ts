/**
 * جمع‌های سبد صفحهٔ فروش — یک تابع خالص که هم کارت «جمع فاکتور» و هم پنل شرکت پشتیبان
 * از آن می‌خوانند.
 *
 * چرا لازم شد: تا ۱۴۰۵/۰۶/۰۹ صفحهٔ فروش دو عدد جدا حساب می‌کرد — یک `total` ساده در
 * `use-cart.ts` (فقط Σ قیمت×تعداد) که در کارتی درشت به‌عنوان «جمع کل» نشان داده می‌شد،
 * و یک محاسبهٔ کامل‌تر داخل `sponsor-panel.tsx`. نتیجه این بود که برای سبدی با ۲۰٪
 * تخفیف دسته، عدد درشت و برجستهٔ صفحه ۱,۸۹۰,۰۰۰ بود در حالی که مبلغ واقعی دریافتی
 * ۱,۵۱۲,۰۰۰ بود و آن عدد پایین‌تر و کم‌رنگ‌تر می‌آمد. برای فروشگاهی که کل مدل فروشش
 * «تخفیف کالا»ست، این یعنی اپراتور مدام عدد اشتباه را به مشتری می‌گوید.
 *
 * همهٔ مبالغ تومان و صحیح‌اند.
 */
import { computeCategoryDiscount } from './compute-sponsor-split'

export interface CartTotalsLine {
  unitPrice: number
  qty: number
  /** درصد تخفیف مؤثر همین قلم (تخفیف خود کالا اگر بود، وگرنه دسته‌اش) */
  discountPercent: number
}

export interface CartTotals {
  /** Σ قیمت واحد × تعداد، پیش از هر تخفیفی */
  subtotal: number
  /** تخفیف دستی اپراتور روی کل فاکتور — هرگز بیشتر از subtotal */
  manualDiscount: number
  /** subtotal − manualDiscount — همان چیزی که API به‌عنوان Invoice.total ذخیره می‌کند */
  total: number
  /** Σ تخفیف اقلام، هرکدام از درصد مؤثر خودش */
  itemDiscount: number
  /** Σ مبلغ اقلامی که تخفیف دارند — پایهٔ سهم شرکت پشتیبان */
  planEligibleBase: number
  /** Σ مبلغ اقلام بدون تخفیف */
  otherItemsTotal: number
  /** مبلغ دریافتی از مشتری پیش از سهم شرکت پشتیبان */
  payable: number
}

export function computeCartTotals(lines: CartTotalsLine[], manualDiscountInput = 0): CartTotals {
  let subtotal = 0
  let itemDiscount = 0
  let planEligibleBase = 0
  let otherItemsTotal = 0

  for (const line of lines) {
    const lineTotal = Math.max(0, Math.round(line.unitPrice * line.qty))
    subtotal += lineTotal
    itemDiscount += computeCategoryDiscount(lineTotal, line.discountPercent)
    if (line.discountPercent > 0) planEligibleBase += lineTotal
    else otherItemsTotal += lineTotal
  }

  // همان سقفی که route handler می‌گذارد (Math.min(discount, subtotal)) — تا پیش‌نمایش
  // صفحه و عدد نهایی سرور هرگز از هم جدا نیفتند
  const manualDiscount = Math.min(Math.max(0, Math.round(manualDiscountInput)), subtotal)
  const total = subtotal - manualDiscount

  return {
    subtotal,
    manualDiscount,
    total,
    itemDiscount,
    planEligibleBase,
    otherItemsTotal,
    // مبلغ دریافتی هرگز منفی نمی‌شود: تخفیف دستی + تخفیف اقلام می‌تواند از جمع بیشتر شود
    payable: Math.max(0, total - itemDiscount),
  }
}
