'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { ExpenseCategorySheet } from './expense-category-sheet'
import { ExpenseFormSheet } from './expense-form-sheet'

export function ExpensesToolbar() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false)

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">هزینه‌ها</h1>
          <span className="text-sm text-muted-foreground">
            هزینهٔ محصول روی بهای تمام‌شده سرشکن می‌شود؛ هزینهٔ دوره مستقیم از سود کم می‌شود
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setIsCategoriesOpen(true)}>
            <KeenIcon icon="setting-2" className="size-4" />
            دسته‌های هزینه
          </Button>
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            هزینهٔ جدید
          </Button>
        </div>
      </div>

      <ExpenseFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      <ExpenseCategorySheet open={isCategoriesOpen} onOpenChange={setIsCategoriesOpen} />
    </>
  )
}
