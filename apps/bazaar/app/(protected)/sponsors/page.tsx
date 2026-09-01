// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/customer-list/page.tsx
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { SponsorFormSheet } from './components/sponsor-form-sheet'
import { SponsorList } from './components/sponsor-list'

export default function SponsorsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">شرکای پشتیبان</h1>
          <span className="text-sm text-muted-foreground">
            قاعدهٔ تقسیم پرداخت هر شرکت با نمایشگاه — درصد سهم شرکت، تخفیف ما و سقف مصرفی هر نفر
          </span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          شرکت جدید
        </Button>
      </div>

      <SponsorList />

      <SponsorFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
