'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ShoppingCart, ChevronLeft, Star, Plus } from 'lucide-react'

interface Product {
  id: string
  name: string
  price: number
  rating: number
  category: string
  inCart: boolean
}

const products: Product[] = [
  { id: '1', name: 'کتاب رشد', price: 120000, rating: 4.8, category: 'کتاب', inCart: false },
  { id: '2', name: 'دفترچهٔ یادداشت', price: 45000, rating: 4.5, category: 'لوازم', inCart: false },
  { id: '3', name: 'خودکار فانتزی', price: 25000, rating: 4.2, category: 'لوازم', inCart: true },
  { id: '4', name: 'کتاب عادت‌های اتمی', price: 150000, rating: 4.9, category: 'کتاب', inCart: false },
]

export default function ShopPage() {
  const [items, setItems] = useState(products)
  const [cartCount, setCartCount] = useState(1)

  const addToCart = (id: string) => {
    setItems((p) => p.map((x) => (x.id === id ? { ...x, inCart: true } : x)))
    setCartCount((c) => c + 1)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">فروشگاه</h1>
        <div className="mr-auto flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          <span className="text-sm font-bold">{cartCount}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {items.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-3 space-y-2">
              <div className="flex h-24 items-center justify-center rounded-lg bg-muted/50">
                <ShoppingCart className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="font-bold text-sm">{p.name}</p>
              <p className="text-xs text-muted-foreground">{p.category}</p>
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                <span className="text-xs">{p.rating}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{p.price.toLocaleString('fa-IR')} تومان</span>
                <Button size="sm" onClick={() => addToCart(p.id)} disabled={p.inCart}>
                  {p.inCart ? 'در سبد' : <Plus className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
