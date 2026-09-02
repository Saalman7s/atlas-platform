'use client'

import { useCallback, useMemo, useState } from 'react'
import type { CartItem, NoBarcodeProduct, ProductLookupResult } from '../types'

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
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.productId)
      if (idx >= 0) {
        // ردیف موجود: تعداد زیاد می‌شود و ردیف به بالای فهرست می‌آید
        const updated = { ...prev[idx], qty: prev[idx].qty + qtyToAdd }
        return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)]
      }
      return [
        {
          productId: product.productId,
          productName: product.name,
          sku: product.sku,
          unitPrice: product.price ?? 0,
          unit: product.unit,
          qty: qtyToAdd,
          barcodeScanned: product.barcodeScanned,
          discountPercent: product.discountPercent,
        },
        ...prev,
      ]
    })
  }, [])

  // افزودن کالای بدون بارکد از طریق جست‌وجوی نام — همیشه با تعداد ۱ شروع می‌شود
  const addNoBarcodeItem = useCallback((product: NoBarcodeProduct) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id)
      if (idx >= 0) {
        const updated = { ...prev[idx], qty: prev[idx].qty + 1 }
        return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)]
      }
      return [
        {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          unitPrice: product.price ?? 0,
          unit: product.unit,
          qty: 1,
          barcodeScanned: null,
          discountPercent: product.discountPercent,
        },
        ...prev,
      ]
    })
  }, [])

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, qty) } : i)))
  }, [])

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId))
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

  const total = useMemo(() => items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0), [items])

  return { items, addItem, addNoBarcodeItem, setQty, removeItem, clear, loadItems, total }
}
