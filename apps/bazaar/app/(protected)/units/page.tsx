// Source: apps/bazaar/app/(protected)/brands/page.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { UnitFormSheet } from './components/unit-form-sheet'
import { UnitList } from './components/unit-list'

export default function UnitsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="text-xl font-semibold text-foreground">واحدهای اندازه‌گیری</h3>
          <span className="text-sm text-muted-foreground">ثبت و مدیریت واحدهای اندازه‌گیری کالاها</span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          واحد جدید
        </Button>
      </div>

      <UnitList />

      <UnitFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
