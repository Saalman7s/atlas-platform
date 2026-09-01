// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/product-list/page.tsx
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { ProductFormSheet } from './components/product-form-sheet'
import { ProductList } from './components/product-list'

export default function ProductsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">محصولات</h1>
          <span className="text-sm text-muted-foreground">ثبت و مدیریت محصولات و بارکد(های) هر کدام</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            محصول جدید
          </Button>
        </div>
      </div>

      <ProductList />

      <ProductFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
