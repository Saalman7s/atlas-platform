// ترتیب سبد: تازه‌ترین کالا باید بالای فهرست باشد (۱۴۰۵/۰۶/۱۱).
// منطق خالص همان چیزی است که داخل setItems اجرا می‌شود؛ این‌جا مستقل تست می‌شود.
import { describe, expect, it } from 'vitest'

interface Row { productId: string; qty: number }

/** همان الگوریتمی که use-cart.ts استفاده می‌کند */
function addToCart(prev: Row[], productId: string, qtyToAdd: number): Row[] {
  const idx = prev.findIndex((i) => i.productId === productId)
  if (idx >= 0) {
    const updated = { ...prev[idx], qty: prev[idx].qty + qtyToAdd }
    return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)]
  }
  return [{ productId, qty: qtyToAdd }, ...prev]
}

describe('ترتیب سبد فروش', () => {
  it('کالای تازه بالای فهرست می‌نشیند', () => {
    let cart: Row[] = []
    cart = addToCart(cart, 'الف', 1)
    cart = addToCart(cart, 'ب', 1)
    cart = addToCart(cart, 'ج', 1)
    expect(cart.map((i) => i.productId)).toEqual(['ج', 'ب', 'الف'])
  })

  // اسکن دوبارهٔ کالای موجود هم باید ردیف را بالا بیاورد — وگرنه اپراتور نمی‌بیند
  // که اسکنش گرفته شد، چون ردیف ممکن است پایین صفحه باشد.
  it('اسکن دوبارهٔ کالای موجود، ردیف را با تعداد به‌روز به بالا می‌آورد', () => {
    let cart: Row[] = []
    cart = addToCart(cart, 'الف', 1)
    cart = addToCart(cart, 'ب', 1)
    cart = addToCart(cart, 'ج', 1)
    cart = addToCart(cart, 'الف', 1) // دوباره اولی
    expect(cart.map((i) => i.productId)).toEqual(['الف', 'ج', 'ب'])
    expect(cart[0].qty).toBe(2)
  })

  it('بستهٔ چندتایی هم همان رفتار را دارد', () => {
    let cart: Row[] = [{ productId: 'الف', qty: 1 }]
    cart = addToCart(cart, 'الف', 6) // بارکد PACK با packQty=6
    expect(cart[0]).toEqual({ productId: 'الف', qty: 7 })
    expect(cart).toHaveLength(1)
  })

  it('هیچ ردیفی گم یا تکراری نمی‌شود', () => {
    let cart: Row[] = []
    for (const id of ['الف', 'ب', 'ج', 'د']) cart = addToCart(cart, id, 1)
    cart = addToCart(cart, 'ب', 1)
    expect(cart).toHaveLength(4)
    expect(new Set(cart.map((i) => i.productId)).size).toBe(4)
  })
})
