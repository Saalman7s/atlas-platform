// Source: apps/bazaar/app/(protected)/accounting/books/page.tsx (همان الگو)
// کارت ۱۴ فاز ۲۴ — مراکز هزینه — ComingSoon را با CRUD واقعی جایگزین می‌کند.
// «مهم ۱» کارت ۱۴: sampleCostCenters هنوز در lib/sample-data هست — ولی این صفحه دیگر
// آن را import نمی‌کند. آن فایل دست نمی‌خورد.
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { CostCenterFormSheet } from './components/cost-center-form-sheet'
import { CostCenterList } from './components/cost-center-list'
import { useCostCenterList } from './hooks/use-cost-centers'

function CostCentersPageInner() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const { data } = useCostCenterList()
  const allItems = data?.data?.items ?? []

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="text-xl font-semibold text-foreground">مراکز هزینه</h3>
          <span className="text-sm text-muted-foreground">
            سرشکن هزینه‌های مشترک بر اساس بخش‌های سازمانی — مستقل از دفتر (ت۲۴)
          </span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          مرکز هزینهٔ جدید
        </Button>
      </div>

      <CostCenterList onCreateClick={() => setIsCreateOpen(true)} />

      <CostCenterFormSheet
        mode="new"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        allItems={allItems}
      />
    </Container>
  )
}

export default function CostCentersPage() {
  return <CostCentersPageInner />
}
