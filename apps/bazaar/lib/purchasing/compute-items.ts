// فاز ۱۷ گام ۱ — محاسبهٔ اقلام فاکتور خرید.
//
// **ناوردای مرکزی این فاز:** `total === Σ netAmount`.
//
// چرا این‌قدر مهم است: `CREDIT_OPEN` روی `total` بسته می‌شود ولی سرشکن هزینه و
// `landedUnitCost` روی `netAmount` اقلام. اگر این دو با هم نخوانند، آوردهٔ اعتباری شرکا
// با بهای تمام‌شدهٔ همان کالاها نمی‌خواند و اختلاف در گزارش سود ظاهر می‌شود، بدون هیچ
// خطای قابل ردیابی.
//
// برای همین «تخفیف کل فاکتور» یک عدد جدا روی سرصفحه نمی‌ماند؛ به نسبت مبلغ اقلام بینشان
// سرشکن و در `discountAmount` خودشان جمع می‌شود. با قاعدهٔ مانده‌دار بند ۶-۳، Σ سهم‌ها
// دقیقاً برابر تخفیف اصلی است.
import { splitProportional } from '@/lib/money/allocate'

export interface PurchaseItemInput {
  productId: string
  /** مقدار در واحد پایه (گرم/میلی‌لیتر/عدد) — از مقدار نمایشی وارد‌شده و ضریب واحد
   *  محصول محاسبه شده (apps/bazaar/lib/units/convert-request-qty.ts)، همان چیزی که در
   *  ستون `PurchaseInvoiceItem.qty` ذخیره می‌شود. */
  qty: number
  /**
   * ضریب واحد نمایشِ همین قلم (۱ برای کالاهای COUNT/بدون‌واحد — یعنی رفتار قدیمی
   * بدون هیچ تغییری). `unitPrice` همیشه به‌ازای واحد نمایش است (فاکتور را چه‌جوری
   * نوشته)، نه واحد پایه — پس برای رسیدن به مبلغ باید دوباره در همین ضریب تقسیم شود.
   */
  factor: number
  unitPrice: number
  discountAmount?: number
}

export interface ComputedPurchaseItem {
  productId: string
  qty: number
  unitPrice: number
  amount: number
  discountAmount: number
  netAmount: number
  allocatedExpense: number
  landedUnitCost: number
}

export interface ComputedPurchaseTotals {
  items: ComputedPurchaseItem[]
  subtotal: number
  discount: number
  total: number
}

/** پیام خطای فارسی برمی‌گرداند اگر ورودی از نظر مالی ناسازگار باشد، وگرنه null. */
export function computePurchaseItems(
  inputs: PurchaseItemInput[],
  headerDiscount: number,
): { error: string } | ComputedPurchaseTotals {
  // ⚠️ تلهٔ اصلی فیچر واحد واقعی: `unitPrice` به‌ازای واحد **نمایش**ی نوشته شده
  // (۶۰٬۰۰۰ بر کیلو)، ولی `qty` این‌جا از قبل به واحد **پایه** تبدیل شده (۱۴۲۳۵ گرم).
  // ضرب خام qty×unitPrice یعنی «۱۴۲۳۵ × ۶۰٬۰۰۰» — هزار برابر غلط. باید دوباره بر
  // factor تقسیم شود تا برگردد به مقیاس واحد نمایش: round(qtyBase × unitPrice ÷ factor).
  const amounts = inputs.map((i) => Math.round((i.qty * i.unitPrice) / i.factor))
  const itemDiscounts = inputs.map((i) => i.discountAmount ?? 0)

  for (let i = 0; i < inputs.length; i++) {
    if (itemDiscounts[i]! > amounts[i]!) {
      return { error: `تخفیف قلم ${i + 1} از مبلغ خودش بیشتر است` }
    }
  }

  const afterItemDiscount = amounts.map((a, i) => a - itemDiscounts[i]!)
  const discountableBase = afterItemDiscount.reduce((a, b) => a + b, 0)
  if (headerDiscount > discountableBase) {
    return { error: 'تخفیف کل فاکتور از مبلغ اقلام بیشتر است' }
  }

  const spreadDiscount = splitProportional(headerDiscount, afterItemDiscount)

  const items: ComputedPurchaseItem[] = inputs.map((input, i) => {
    const discountAmount = itemDiscounts[i]! + spreadDiscount[i]!
    const netAmount = amounts[i]! - discountAmount
    return {
      productId: input.productId,
      qty: input.qty,
      unitPrice: input.unitPrice,
      amount: amounts[i]!,
      discountAmount,
      netAmount,
      // هنوز هیچ سند هزینه‌ای نیامده — تمام‌شده در این لحظه فقط خودِ خرید است. با اولین
      // ExpenseDoc از نوع PRODUCT_COST هر دو عدد بازمحاسبه می‌شوند.
      allocatedExpense: 0,
      landedUnitCost: input.qty > 0 ? Math.round(netAmount / input.qty) : 0,
    }
  })

  const subtotal = amounts.reduce((a, b) => a + b, 0)
  const discount = items.reduce((a, b) => a + b.discountAmount, 0)
  const total = items.reduce((a, b) => a + b.netAmount, 0)

  return { items, subtotal, discount, total }
}
