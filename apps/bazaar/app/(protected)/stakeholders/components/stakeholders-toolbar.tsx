// دکمهٔ «ذی‌نفع جدید» state دارد، پس در یک کامپوننت کلاینت جدا از صفحهٔ سرور نشسته —
// همان تفکیکی که exhibitions با نگه‌داشتن Sheet در صفحهٔ کلاینت انجام می‌دهد.
'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { StakeholderFormSheet } from './stakeholder-form-sheet'
import { ProfitShareSettingsSheet } from './profit-share-settings-sheet'

export function StakeholdersToolbar() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">ذی‌نفعان و سرمایه</h1>
          <span className="text-sm text-muted-foreground">
            شرکا و سرمایه‌گذارها — مانده سرمایهٔ هر نفر جمع حرکت‌های دفتر اوست
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsSettingsOpen(true)}>
            <KeenIcon icon="setting-2" className="size-4" />
            تنظیم سهم سرمایه
          </Button>
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            ذی‌نفع جدید
          </Button>
        </div>
      </div>

      <StakeholderFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} stakeholder={null} />
      <ProfitShareSettingsSheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />
    </>
  )
}
