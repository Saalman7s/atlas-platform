'use client'

import { useCallback, useMemo, useState } from 'react'
import type { CartItem, ProductLookupResult } from '../types'

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([])

  // اگر همان محصول (بر اساس productId، نه بارکد) دوباره اسکن شود، ردیف موجود تجمیع می‌شود
  const addItem = useCallback((product: ProductLookupResult) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.productId)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 }
        return next
      }
      return [
        ...prev,
        {
          productId: product.productId,
          productName: product.name,
          unitPrice: product.price ?? 0,
          qty: 1,
          barcodeScanned: product.barcodeScanned,
        },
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

  const total = useMemo(() => items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0), [items])

  return { items, addItem, setQty, removeItem, clear, total }
}
