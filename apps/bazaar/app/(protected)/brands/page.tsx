// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/category-list/page.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { BrandFormSheet } from './components/brand-form-sheet'
import { BrandList } from './components/brand-list'

export default function BrandsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="text-xl font-semibold text-foreground">برندها</h3>
          <span className="text-sm text-muted-foreground">ثبت و مدیریت برندهای محصولات</span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          برند جدید
        </Button>
      </div>

      <BrandList />

      <BrandFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
