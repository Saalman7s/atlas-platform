// کارت ۱۷ فاز ۲۷ — گروه افزودن سریع هایپرمارکت.
//
// Q18=الف: دستهٔ افزودن سریع از تنظیمات سازمان (نه slug ثابت) — باید گروه برگ باشد (Q1).
// بررسی برگ‌بودن روی سرور (assertLeafCategory در route.ts) انجام می‌شود؛ اینجا فقط
// گروه‌هایی که فرزند دارند با یادداشت «(دارای زیرگروه — قابل انتخاب نیست)» نشان داده
// می‌شوند تا کاربر پیش از ثبت متوجه شود.
'use client'

import { Card, CardHeader, CardTitle, Label } from '@atlas/ui'
import { useCategoryList } from '../../categories/hooks/use-categories'
import type { CategoryRow } from '../../categories/types'

interface QuickAddCategoryCardProps {
  categoryId: string | null
  onCategoryChange: (id: string | null) => void
}

/** آیا دسته دارای فرزند است (در سمت کلاینت — برای راهنمایی بصری، نه اعتبارسنجی اصلی) */
function hasChildrenClient(id: string, all: CategoryRow[]): boolean {
  return all.some((c) => c.parentId === id)
}

export function QuickAddCategoryCard({ categoryId, onCategoryChange }: QuickAddCategoryCardProps) {
  const categories = useCategoryList()
  const allItems = categories.data?.data.items ?? []

  return (
    <Card className="p-5 space-y-4">
      <CardHeader className="px-0 pt-0">
        <CardTitle>گروه افزودن سریع هایپرمارکت</CardTitle>
      </CardHeader>

      <p className="text-xs text-muted-foreground">
        دستهٔ پیش‌فرض برای ثبت سریع کالا از صفحهٔ هایپرمارکت. باید گروه برگ باشد (بدون
        زیرگروه). خالی = fallback به دستهٔ با نام‌مستعار «hypermarket».
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="quickAddCategoryId">گروه افزودن سریع</Label>
        <select
          id="quickAddCategoryId"
          className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
          value={categoryId ?? ''}
          onChange={(e) => onCategoryChange(e.target.value || null)}
        >
          <option value="">بدون تنظیم (fallback به «hypermarket»)</option>
          {allItems.map((c) => {
            const isParent = hasChildrenClient(c.id, allItems)
            return (
              <option key={c.id} value={c.id} disabled={isParent}>
                {c.name}
                {isParent ? ' (دارای زیرگروه — قابل انتخاب نیست)' : ''}
              </option>
            )
          })}
        </select>
      </div>
    </Card>
  )
}
