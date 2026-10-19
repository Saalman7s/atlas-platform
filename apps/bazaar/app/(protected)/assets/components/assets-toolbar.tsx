// Source: apps/bazaar/app/(protected)/expenses/components/expenses-toolbar.tsx (همان الگو)
// فاز ۲۱ — نوار ابزار صفحهٔ دفتر دارایی ثابت.
'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { AssetGroupSheet } from './asset-group-sheet'
import { AssetFormSheet } from './asset-form-sheet'

export function AssetsToolbar() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isGroupsOpen, setIsGroupsOpen] = useState(false)

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">دفتر دارایی ثابت</h1>
          <span className="text-sm text-muted-foreground">
            کارت دارایی، استهلاک خط مستقیم و نزولی، ارزش دفتری جاری
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setIsGroupsOpen(true)}>
            <KeenIcon icon="setting-2" className="size-4" />
            گروه‌های دارایی
          </Button>
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            دارایی جدید
          </Button>
        </div>
      </div>

      <AssetFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      <AssetGroupSheet open={isGroupsOpen} onOpenChange={setIsGroupsOpen} />
    </>
  )
}
