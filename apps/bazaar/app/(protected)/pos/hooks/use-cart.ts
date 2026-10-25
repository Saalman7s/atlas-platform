'use client'

import { useCallback, useMemo, useState } from 'react'
import type { CartTotalsLine } from '@/lib/pricing/compute-cart-totals'
import type { CartItem, NoBarcodeProduct, ProductLookupResult } from '../types'

/**
 * قیمت مؤثر یک قلم سبد. قلم اشانتیون (فاز ۱۹ پ۳، OQ-5 = ب) همیشه صفر است، ولی
 * `unitPrice`ش دست‌نخورده می‌ماند تا برداشتن علامت، قیمت کالا را برگرداند.
 */
export function effectiveUnitPrice(item: Pick<CartItem, 'unitPrice' | 'isFreebie'>): number {
  return item.isFreebie ? 0 : item.unitPrice
}

/**
 * سبد ⇒ ورودی `computeCartTotals`.
 *
 * ⚠️ قلم اشانتیون با قیمت **صفر** و درصد تخفیف **صفر** وارد می‌شود، نه با تخفیف ۱۰۰٪ —
 * عمداً. مسیر تخفیف مبلغ را داخل `itemDiscount` و از آن داخل `planEligibleBase` (پایهٔ
 * سهم شرکت پشتیبان) می‌برد؛ قلمی که مبلغش صفر است هیچ‌کدام را نباید لمس کند. سمت سرور
 * هم کارت ۱۷ همین کار را می‌کند (`resolveFreebieLine` ⇒ `planEligible: false`)، پس
 * پیش‌نمایش صفحه و عدد نهایی فاکتور از هم جدا نمی‌افتند.
 */
export function cartTotalsLines(items: CartItem[]): CartTotalsLine[] {
  return items.map((item) => ({
    unitPrice: effectiveUnitPrice(item),
    qty: item.qty,
    discountPercent: item.isFreebie ? 0 : item.discountPercent,
  }))
}

/**
 * افزودن/تجمیع یک قلم — همان الگوریتم مشترک `addItem` و `addNoBarcodeItem`.
 *
 * ردیف موجود (بر اساس `productId`) تعدادش زیاد می‌شود و به **بالای** فهرست می‌آید؛ بقیهٔ
 * فیلدهایش — از جمله علامت اشانتیون — دست‌نخورده می‌مانند، یعنی اسکن دوبارهٔ کالایی که
 * مدیر اشانتیون علامت زده همان اشانتیون می‌ماند و فقط تعدادش بالا می‌رود.
 *
 * عمداً تابع خالصِ صادرشده است، نه منطق درون‌خطیِ `setItems`: تست سبد همین را فراخوانی
 * می‌کند. پیش از این، `use-cart.test.ts` نسخهٔ دستیِ همین الگوریتم را داشت و می‌توانست
 * بی‌صدا از کد واقعی جدا بیفتد.
 */
export function upsertCartItem(prev: CartItem[], line: CartItem): CartItem[] {
  const idx = prev.findIndex((i) => i.productId === line.productId)
  if (idx >= 0) {
    const updated = { ...prev[idx], qty: prev[idx].qty + line.qty }
    return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)]
  }
  return [line, ...prev]
}

/** علامت اشانتیونِ یک قلم را برمی‌گرداند — ترتیب سبد دست‌نخورده می‌ماند. */
export function toggleCartItemFreebie(prev: CartItem[], productId: string): CartItem[] {
  return prev.map((i) => (i.productId === productId ? { ...i, isFreebie: !i.isFreebie } : i))
}

/** Σ قیمت مؤثر × تعداد — قلم اشانتیون هیچ سهمی ندارد. */
export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + effectiveUnitPrice(i) * i.qty, 0)
}

/**
 * ⚠️ ترتیب سبد: تازه‌ترین کالا **بالای** فهرست است (۱۴۰۵/۰۶/۱۱).
 *
 * محرک از میدان: سر صندوق، هر اسکن ردیف را ته فهرست اضافه می‌کرد. با سبد بلند،
 * چیزی که همین الان اسکن شده زیر خط دید می‌افتاد و اپراتور برای اطمینان از درست
 * خوانده‌شدنش باید اسکرول می‌کرد.
 *
 * همین منطق برای اسکن دوبارهٔ کالای موجود هم اعمال می‌شود: ردیف با تعداد به‌روزشده
 * به بالا می‌آید، نه اینکه سر جای قدیمی‌اش زیاد شود. معیار «آخرین چیزی که لمس شد
 * بالاست» است، نه «آخرین چیزی که تازه بود».
 *
 * ترتیب نمایش و ترتیب داده عمداً یکی نگه داشته شده‌اند — فیش هم به همان ترتیبی چاپ
 * می‌شود که اپراتور روی صفحه دید، پس هنگام تطبیق فیش با صفحه سردرگمی پیش نمی‌آید.
 */
export function useCart() {
  const [items, setItems] = useState<CartItem[]>([])

  // اگر همان محصول (بر اساس productId، نه بارکد) دوباره اسکن شود، ردیف موجود تجمیع می‌شود
  // اسکن بارکد PACK باید packQty عدد اضافه کند، نه یکی
  const addItem = useCallback((product: ProductLookupResult) => {
    const qtyToAdd = product.packQty > 0 ? product.packQty : 1
    setItems((prev) =>
      upsertCartItem(prev, {
        productId: product.productId,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.price ?? 0,
        unit: product.unit,
        qty: qtyToAdd,
        barcodeScanned: product.barcodeScanned,
        discountPercent: product.discountPercent,
        // کالای تازه هرگز خودش اشانتیون نمی‌شود؛ مدیر بعد از افزودن علامتش می‌زند
        isFreebie: false,
      }),
    )
  }, [])

  // افزودن کالای بدون بارکد از طریق جست‌وجوی نام — همیشه با تعداد ۱ شروع می‌شود
  const addNoBarcodeItem = useCallback((product: NoBarcodeProduct) => {
    setItems((prev) =>
      upsertCartItem(prev, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.price ?? 0,
        unit: product.unit,
        qty: 1,
        barcodeScanned: null,
        discountPercent: product.discountPercent,
        isFreebie: false,
      }),
    )
  }, [])

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, qty) } : i)))
  }, [])

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId))
  }, [])

  /**
   * علامت‌زدن/برداشتن اشانتیونِ یک قلم (فاز ۱۹ پ۳). فقط مدیر این کلید را می‌بیند؛
   * گیت واقعی ۴۰۳ سمت سرور است (کارت ۱۷).
   */
  const toggleFreebie = useCallback((productId: string) => {
    setItems((prev) => toggleCartItemFreebie(prev, productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  /**
   * جایگزینی کل سبد با اقلام یک پیش‌فاکتور — «اصلاح/ادامه خرید» در فهرست فاکتورها و
   * بازیابی پیش‌نویسِ ذخیرهٔ خودکار بعد از قطعی برق (۱۴۰۵/۰۶/۱۲).
   *
   * ⚠️ ترتیب ورودی دست‌نخورده می‌ماند: اقلام همان‌طور که در فاکتور ذخیره شده‌اند برمی‌گردند،
   * چون همان ترتیبی است که اپراتور موقع اسکن دیده بود. اسکن بعدی طبق قاعدهٔ همیشگی
   * ردیفش را می‌برد بالای همین فهرست.
   */
  const loadItems = useCallback((next: CartItem[]) => setItems(next), [])

  const total = useMemo(() => cartTotal(items), [items])

  return { items, addItem, addNoBarcodeItem, setQty, removeItem, toggleFreebie, clear, loadItems, total }
}
