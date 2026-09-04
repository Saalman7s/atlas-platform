// دکمهٔ «ذی‌نفع جدید» state دارد، پس در یک کامپوننت کلاینت جدا از صفحهٔ سرور نشسته —
// همان تفکیکی که exhibitions با نگه‌داشتن Sheet در صفحهٔ کلاینت انجام می‌دهد.
'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { StakeholderFormSheet } from './stakeholder-form-sheet'

export function StakeholdersToolbar() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">ذی‌نفعان و سرمایه</h1>
          <span className="text-sm text-muted-foreground">
            شرکا و سرمایه‌گذارها — مانده سرمایهٔ هر نفر جمع حرکت‌های دفتر اوست
          </span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          ذی‌نفع جدید
        </Button>
      </div>

      <StakeholderFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} stakeholder={null} />
    </>
  )
}
