// ترتیب سبد: تازه‌ترین کالا باید بالای فهرست باشد (۱۴۰۵/۰۶/۱۱).
//
// ۱۴۰۵/۰۸/۰۱ (فاز ۱۹ پ۳، کارت ۱۸): این فایل تا امروز نسخهٔ **دستیِ** الگوریتم سبد را
// داشت و خودِ `use-cart.ts` را فراخوانی نمی‌کرد — یعنی می‌توانست بی‌صدا از کد واقعی جدا
// بیفتد. حالا توابع خالصِ همان هوک import می‌شوند (`upsertCartItem`،
// `toggleCartItemFreebie`، `cartTotal`، `cartTotalsLines`). هر چهار سنجهٔ قبلی سر جایشان
// هستند، فقط روی کد واقعی اجرا می‌شوند. (تست خودِ هوک با renderHook ممکن نیست: این اپ
// نه jsdom دارد نه @testing-library/react.)
import { describe, expect, it } from 'vitest'
import { computeCartTotals } from '@/lib/pricing/compute-cart-totals'
import {
  applyFetchedPrice,
  cartSubmitBlockReason,
  cartTotal,
  cartTotalsLines,
  effectiveUnitPrice,
  needsServerPrice,
  toggleCartItemFreebie,
  upsertCartItem,
} from './use-cart'
import type { CartItem } from '../types'

/** یک قلم سبد با مقادیر پیش‌فرض — تست فقط فیلدهای مهم خودش را می‌دهد */
function line(productId: string, qty: number, extra: Partial<CartItem> = {}): CartItem {
  return {
    productId,
    productName: `کالای ${productId}`,
    sku: `SKU-${productId}`,
    unitPrice: 100_000,
    unit: null,
    qty,
    barcodeScanned: null,
    discountPercent: 0,
    isFreebie: false,
    ...extra,
  }
}

const addToCart = (prev: CartItem[], productId: string, qtyToAdd: number) =>
  upsertCartItem(prev, line(productId, qtyToAdd))

describe('ترتیب سبد فروش', () => {
  it('کالای تازه بالای فهرست می‌نشیند', () => {
    let cart: CartItem[] = []
    cart = addToCart(cart, 'الف', 1)
    cart = addToCart(cart, 'ب', 1)
    cart = addToCart(cart, 'ج', 1)
    expect(cart.map((i) => i.productId)).toEqual(['ج', 'ب', 'الف'])
  })

  // اسکن دوبارهٔ کالای موجود هم باید ردیف را بالا بیاورد — وگرنه اپراتور نمی‌بیند
  // که اسکنش گرفته شد، چون ردیف ممکن است پایین صفحه باشد.
  it('اسکن دوبارهٔ کالای موجود، ردیف را با تعداد به‌روز به بالا می‌آورد', () => {
    let cart: CartItem[] = []
    cart = addToCart(cart, 'الف', 1)
    cart = addToCart(cart, 'ب', 1)
    cart = addToCart(cart, 'ج', 1)
    cart = addToCart(cart, 'الف', 1) // دوباره اولی
    expect(cart.map((i) => i.productId)).toEqual(['الف', 'ج', 'ب'])
    expect(cart[0].qty).toBe(2)
  })

  it('بستهٔ چندتایی هم همان رفتار را دارد', () => {
    let cart: CartItem[] = [line('الف', 1)]
    cart = addToCart(cart, 'الف', 6) // بارکد PACK با packQty=6
    expect(cart).toHaveLength(1)
    expect(cart[0].productId).toBe('الف')
    expect(cart[0].qty).toBe(7)
  })

  it('هیچ ردیفی گم یا تکراری نمی‌شود', () => {
    let cart: CartItem[] = []
    for (const id of ['الف', 'ب', 'ج', 'د']) cart = addToCart(cart, id, 1)
    cart = addToCart(cart, 'ب', 1)
    expect(cart).toHaveLength(4)
    expect(new Set(cart.map((i) => i.productId)).size).toBe(4)
  })
})

// فاز ۱۹ پ۳ (OQ-5 = ب): قلم اشانتیونِ مشتری — برچسب «اشانتیون» و مبلغ ۰ روی فاکتور و
// فیش، جزو تعداد و بیرون از درآمد.
describe('قلم اشانتیون در سبد فروش', () => {
  it('افزودن قلم اشانتیون جمع سبد را تغییر نمی‌دهد', () => {
    const paid = [line('الف', 2, { unitPrice: 150_000 })]
    const before = cartTotal(paid)
    const withFreebie = upsertCartItem(paid, line('ب', 3, { unitPrice: 90_000, isFreebie: true }))
    expect(withFreebie).toHaveLength(2)
    expect(cartTotal(withFreebie)).toBe(before)
    expect(cartTotal(withFreebie)).toBe(300_000)
  })

  it('برداشتن علامت اشانتیون، قیمت کالا را برمی‌گرداند', () => {
    const cart = [line('الف', 2, { unitPrice: 90_000, isFreebie: true })]
    expect(effectiveUnitPrice(cart[0])).toBe(0)
    expect(cartTotal(cart)).toBe(0)

    const unmarked = toggleCartItemFreebie(cart, 'الف')
    expect(unmarked[0].isFreebie).toBe(false)
    // قیمت کاتالوگ هرگز صفر نشده بود، پس همان برمی‌گردد
    expect(unmarked[0].unitPrice).toBe(90_000)
    expect(cartTotal(unmarked)).toBe(180_000)

    // و دوباره علامت‌زدن همان صفر را می‌دهد (رفت‌وبرگشت بی‌اتلاف)
    expect(cartTotal(toggleCartItemFreebie(unmarked, 'الف'))).toBe(0)
  })

  it('تعداد قلم اشانتیون مثل هر قلم دیگری ویرایش می‌شود و قلم اشانتیون می‌ماند', () => {
    const cart = [line('الف', 1, { isFreebie: true }), line('ب', 1)]
    // همان کاری که setQty در هوک می‌کند
    const edited = cart.map((i) => (i.productId === 'الف' ? { ...i, qty: 5 } : i))
    expect(edited[0].qty).toBe(5)
    expect(edited[0].isFreebie).toBe(true)
    // تعداد روی مبلغ اثر ندارد (۰ × هر تعداد = ۰) ولی خودش برای گزارش تعداد می‌ماند
    expect(cartTotal(edited)).toBe(100_000)

    // اسکن دوبارهٔ همان کالا هم علامت را حفظ می‌کند، فقط تعداد را بالا می‌برد
    const rescanned = upsertCartItem(edited, line('الف', 2))
    expect(rescanned[0].productId).toBe('الف')
    expect(rescanned[0].qty).toBe(7)
    expect(rescanned[0].isFreebie).toBe(true)
  })

  it('قلم اشانتیون مثل هر قلم دیگری حذف می‌شود', () => {
    const cart = [line('الف', 1, { isFreebie: true }), line('ب', 2)]
    // همان کاری که removeItem در هوک می‌کند
    const removed = cart.filter((i) => i.productId !== 'الف')
    expect(removed.map((i) => i.productId)).toEqual(['ب'])
    expect(cartTotal(removed)).toBe(200_000)
  })

  it('سهم قلم اشانتیون در هر سه عدد کارت «جمع فاکتور» صفر است و از مسیر تخفیف نمی‌گذرد', () => {
    const paidOnly = [line('الف', 2, { unitPrice: 150_000, discountPercent: 20 })]
    const withFreebie = [
      ...paidOnly,
      // قلم اشانتیونی که درصد تخفیف دسته هم دارد — نباید هیچ‌کدام را لمس کند
      line('ب', 3, { unitPrice: 90_000, discountPercent: 20, isFreebie: true }),
    ]

    const before = computeCartTotals(cartTotalsLines(paidOnly))
    const after = computeCartTotals(cartTotalsLines(withFreebie))

    expect(after.subtotal).toBe(before.subtotal)
    expect(after.itemDiscount).toBe(before.itemDiscount)
    expect(after.total).toBe(before.total)
    expect(after.payable).toBe(before.payable)
    // پایهٔ سهم شرکت پشتیبان هم دست‌نخورده — قلم صفر مشمول طرح نیست (کارت ۱۷:
    // resolveFreebieLine ⇒ planEligible: false)
    expect(after.planEligibleBase).toBe(before.planEligibleBase)
  })

  it('سبدی که فقط اشانتیون دارد همهٔ عددهایش صفر است', () => {
    const totals = computeCartTotals(cartTotalsLines([line('الف', 4, { isFreebie: true })]))
    expect(totals.subtotal).toBe(0)
    expect(totals.itemDiscount).toBe(0)
    expect(totals.total).toBe(0)
    expect(totals.payable).toBe(0)
    expect(totals.planEligibleBase).toBe(0)
  })
})

// فاز ۱۹ پ۳ کارت ۱۸c — ۰۴ ۱۴۰۵/۰۸/۰۳: پاسخ به سه پرسش بازماندهٔ کارت ۱۸.
describe('کارت ۱۸c بند ۱ — ثبت فاکتور دست اپراتور وقتی سبد اشانتیون دارد', () => {
  it('سبد خالی، هر کسی باشد، قابل ثبت نیست', () => {
    expect(cartSubmitBlockReason([], true)).toBe('EMPTY')
    expect(cartSubmitBlockReason([], false)).toBe('EMPTY')
  })

  it('اپراتور با قلم اشانتیون مسدود می‌شود، مدیر با همان سبد نه', () => {
    const cart = [line('الف', 1, { isFreebie: true })]
    expect(cartSubmitBlockReason(cart, false)).toBe('FREEBIE_OPERATOR')
    expect(cartSubmitBlockReason(cart, true)).toBeNull()
  })

  it('سبدِ بدون قلم اشانتیون برای اپراتور هم قابل ثبت است', () => {
    expect(cartSubmitBlockReason([line('الف', 1)], false)).toBeNull()
  })

  it('قیمتِ در راه، حتی برای مدیر، ثبت را مسدود می‌کند — پیش از اشانتیون بررسی می‌شود', () => {
    const cart = [line('الف', 1, { isFreebie: true, priceLoading: true })]
    expect(cartSubmitBlockReason(cart, true)).toBe('PRICE_LOADING')
    expect(cartSubmitBlockReason(cart, false)).toBe('PRICE_LOADING')
  })
})

// ۰۴ ۱۴۰۵/۰۸/۰۳ (کارت ۱۸c بند ۲): «قیمت از سرور گرفته شود» — برداشتن اشانتیون از قلمِ
// «ادامه‌دادهٔ» یک پیش‌فاکتورِ اشانتیونی (unitPrice=۰ از `resolveFreebieLine`).
describe('کارت ۱۸c بند ۲ — قیمتِ قلمِ بازیابی‌شده بعد از برداشتن اشانتیون', () => {
  it('قلمِ اشانتیونِ بازیابی‌شده (unitPrice=۰) بعد از برداشتن علامت، نیاز به قیمت سرور دارد', () => {
    // دقیقاً حالتِ loadItems در page.tsx: resolveFreebieLine چهار فیلد قیمتی را صفر کرده بود
    const resumed = line('الف', 2, { unitPrice: 0, isFreebie: true })
    expect(needsServerPrice({ unitPrice: resumed.unitPrice, isFreebie: false })).toBe(true)
  })

  it('قلم اشانتیونِ عادی (هنوز اشانتیون) نیازی به قیمت سرور ندارد', () => {
    expect(needsServerPrice({ unitPrice: 0, isFreebie: true })).toBe(false)
  })

  it('قلمِ غیراشانتیون با قیمت کاتالوگ شناخته‌شده نیازی به قیمت سرور ندارد', () => {
    expect(needsServerPrice({ unitPrice: 90_000, isFreebie: false })).toBe(false)
  })

  it('برداشتن علامت اشانتیون از قلم بی‌قیمت، priceLoading را روشن می‌کند', () => {
    const cart = [line('الف', 2, { unitPrice: 0, isFreebie: true })]
    const toggled = toggleCartItemFreebie(cart, 'الف')
    expect(toggled[0].isFreebie).toBe(false)
    expect(toggled[0].priceLoading).toBe(true)
    // تا رسیدن قیمت، مبلغ مؤثر هنوز صفر است — UI این را نشان نمی‌دهد (بند ۲: never ۰)
    expect(effectiveUnitPrice(toggled[0])).toBe(0)
  })

  it('برداشتن علامت اشانتیون از قلمی با قیمت کاتالوگ شناخته‌شده، priceLoading نمی‌خواهد', () => {
    const cart = [line('الف', 2, { unitPrice: 90_000, isFreebie: true })]
    const toggled = toggleCartItemFreebie(cart, 'الف')
    expect(toggled[0].priceLoading).toBeFalsy()
    expect(effectiveUnitPrice(toggled[0])).toBe(90_000)
  })

  it('اشانتیون‌کردن دوباره، priceLoading را خاموش می‌کند', () => {
    const loading = [{ ...line('الف', 1, { isFreebie: false }), priceLoading: true }]
    const toggled = toggleCartItemFreebie(loading, 'الف')
    expect(toggled[0].isFreebie).toBe(true)
    expect(toggled[0].priceLoading).toBe(false)
  })

  it('applyFetchedPrice قیمت و درصد تخفیفِ رسیده را می‌نشاند و priceLoading را خاموش می‌کند', () => {
    const cart = [{ ...line('الف', 2, { unitPrice: 0, isFreebie: false }), priceLoading: true }]
    const updated = applyFetchedPrice(cart, 'الف', { unitPrice: 75_000, discountPercent: 10 })
    expect(updated[0].unitPrice).toBe(75_000)
    expect(updated[0].discountPercent).toBe(10)
    expect(updated[0].priceLoading).toBe(false)
  })

  it('applyFetchedPrice روی قلمِ حذف‌شده بی‌اثر است', () => {
    const cart = [line('ب', 1)]
    expect(applyFetchedPrice(cart, 'الف', { unitPrice: 1, discountPercent: 0 })).toEqual(cart)
  })
})
